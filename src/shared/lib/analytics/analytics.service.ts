import { isPlatformServer } from '@angular/common';
import {
    DOCUMENT,
    DestroyRef,
    Injectable,
    PLATFORM_ID,
    effect,
    inject,
    untracked,
} from '@angular/core';

import { ApiPaths } from '../../api/api.paths';
import { BaseApiService } from '../../api/base-api.service';
import { AnalyticsEventDto, AnalyticsEventName } from '../../api/contracts';
import { CookieConsentStore } from '../consent';
import { AnalyticsQueue, isTrackingDisabled, pagePath } from './analytics-queue';

/** Как часто отправлять накопленное, если пачка не набралась */
const FLUSH_INTERVAL_MS = 10_000;
/** Сколько событий держим, пока посетитель не ответил на уведомление о cookie */
const MAX_PENDING_EVENTS = 50;

export interface TrackOptions {
    lessonId?: string | null;
}

/**
 * Своя аналитика: события копятся и уходят пачкой раз в 10 с, при 20 событиях
 * и при уходе со страницы (fetch keepalive). Без cookie и localStorage; при Do Not
 * Track / Global Privacy Control не собирается ничего. Ошибки отправки глотаются:
 * аналитика никогда не ломает интерфейс. Админов и ботов отсекает сервер.
 *
 * Только с разрешения посетителя (CookieConsentStore, Политика cookie): пока он не
 * ответил на уведомление, события ждут в памяти вкладки и не уходят на сервер;
 * «Принять» — отправляются, «Только необходимые» — выбрасываются и больше не копятся.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService extends BaseApiService {
    private readonly document = inject(DOCUMENT);
    private readonly consent = inject(CookieConsentStore);
    /** События до ответа на уведомление о cookie */
    private pending: AnalyticsEventDto[] = [];
    /** На сервере не собираем: просмотр посчитается в браузере после гидратации */
    private readonly disabled =
        this.environment.demoMode === true ||
        isPlatformServer(inject(PLATFORM_ID)) ||
        isTrackingDisabled(this.document.defaultView?.navigator);
    private readonly queue = new AnalyticsQueue((events, keepalive) =>
        this.send(events, keepalive),
    );
    private timer: ReturnType<typeof setTimeout> | null = null;
    /** document.referrer — только у первого просмотра: дальше переходы внутри SPA */
    private referrerPending = true;

    constructor() {
        super();
        const view = this.document.defaultView;
        if (this.disabled || !view) return;

        // Ответ на уведомление: «Принять» — ожидающие события уходят, иначе выбрасываются
        effect(() => {
            const choice = this.consent.choice();
            if (choice === null) return;
            const waiting = this.pending;
            this.pending = [];
            if (choice === 'all') untracked(() => waiting.forEach((event) => this.enqueue(event)));
        });

        const flushNow = (): void => this.flush(true);
        const onVisibility = (): void => {
            if (this.document.visibilityState === 'hidden') flushNow();
        };
        view.addEventListener('pagehide', flushNow);
        this.document.addEventListener('visibilitychange', onVisibility);
        inject(DestroyRef).onDestroy(() => {
            view.removeEventListener('pagehide', flushNow);
            this.document.removeEventListener('visibilitychange', onVisibility);
            this.flush(true);
        });
    }

    trackPageView(url: string): void {
        // Проверка до чтения document: серверный DOM (domino) бросает NotYetImplemented
        // на document.referrer, а на сервере событие всё равно не отправляется
        if (this.disabled) return;
        const referrer = this.referrerPending ? this.document.referrer || null : null;
        this.referrerPending = false;
        this.enqueue({ name: 'PAGE_VIEW', path: pagePath(url), referrer });
    }

    /** Событие текущей страницы: открыт урок, запущено видео, скачан сертификат… */
    track(name: Exclude<AnalyticsEventName, 'PAGE_VIEW'>, options: TrackOptions = {}): void {
        if (this.disabled) return;
        const path = pagePath(this.document.location?.pathname ?? '/');
        this.enqueue({ name, path, lessonId: options.lessonId ?? null });
    }

    private enqueue(event: AnalyticsEventDto): void {
        if (this.disabled) return;
        const choice = this.consent.choice();
        if (choice === 'necessary') return;
        if (choice === null) {
            if (this.pending.length < MAX_PENDING_EVENTS) this.pending.push(event);
            return;
        }
        if (this.queue.push(event)) {
            this.flush(false);
            return;
        }
        this.timer ??= setTimeout(() => this.flush(false), FLUSH_INTERVAL_MS);
    }

    private flush(keepalive: boolean): void {
        if (this.timer !== null) {
            clearTimeout(this.timer);
            this.timer = null;
        }
        this.queue.flush(keepalive);
    }

    private send(events: AnalyticsEventDto[], keepalive: boolean): void {
        this.http
            .post<unknown>(this.url(ApiPaths.ANALYTICS.EVENTS), { events }, { keepalive })
            .subscribe({ error: () => undefined });
    }
}
