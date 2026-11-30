import { HttpBackend, HttpClient } from '@angular/common/http';
import {
    Injectable,
    InjectionToken,
    PendingTasks,
    type Signal,
    type StateKey,
    TransferState,
    type WritableSignal,
    inject,
    makeStateKey,
    signal,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { type Observable, finalize, from } from 'rxjs';

import { stripSvgActiveContent } from '../../lib/html/svg-sanitize';
import { BUNDLED_ICON_SOURCE } from './bundled-icon-source';
import { IconName } from './icon.types';

const ICONS_BASE_PATH = '/icons';

/**
 * Откуда SSR-сервер берёт SVG: с диска (browser/icons), а не HTTP-запросом к самому
 * себе. Задаётся только в app.config.server.ts; в браузере — null.
 */
export const SERVER_ICON_SOURCE = new InjectionToken<((name: IconName) => Promise<string>) | null>(
    'SERVER_ICON_SOURCE',
    { providedIn: 'root', factory: () => null },
);

const stateKey = (name: IconName): StateKey<string> => makeStateKey<string>(`icon:${name}`);

/**
 * Иконки как сигналы: один сигнал на имя, общий для всех <app-icon> с этим именем.
 *
 * HttpClient поверх HttpBackend — мимо apiInterceptor: иконки — статика со своего
 * origin, им не нужны cookie, префикс apiUrl и refresh-логика.
 *
 * SSR: сервер читает SVG с диска и кладёт разметку в TransferState; браузер при
 * гидратации получает её СИНХРОННО — сигнал создаётся уже со значением. Иначе в первый
 * клиентский кадр иконка была бы пустой, Angular выбросил бы серверную разметку,
 * и все иконки «мигали» бы при загрузке.
 */
@Injectable({ providedIn: 'root' })
export class IconService {
    private readonly http = new HttpClient(inject(HttpBackend));
    private readonly sanitizer = inject(DomSanitizer);
    private readonly transferState = inject(TransferState);
    private readonly serverSource = inject(SERVER_ICON_SOURCE);
    /** SSR ждёт незавершённые задачи: без этого HTML ушёл бы раньше, чем прочитан SVG */
    private readonly pendingTasks = inject(PendingTasks);
    private readonly icons = new Map<IconName, WritableSignal<SafeHtml | null>>();

    /** null — ещё грузится или не загрузилась (следующий запрос иконки повторит загрузку) */
    icon(name: IconName): Signal<SafeHtml | null> {
        const existing = this.icons.get(name);
        if (existing) return existing;

        const key = stateKey(name);
        const transferred = this.transferState.get(key, null);
        const state = signal<SafeHtml | null>(
            transferred === null ? null : this.toSafe(transferred),
        );
        this.icons.set(name, state);
        if (transferred === null) this.fetch(name, key, state);
        return state;
    }

    private fetch(
        name: IconName,
        key: StateKey<string>,
        state: WritableSignal<SafeHtml | null>,
    ): void {
        // HttpClient сам регистрирует задачу; чтение с диска на сервере — нет
        const done = this.serverSource ? this.pendingTasks.add() : null;
        const source$: Observable<string> = this.serverSource
            ? from(this.serverSource(name))
            : BUNDLED_ICON_SOURCE
              ? from(BUNDLED_ICON_SOURCE(name))
              : this.http.get(`${ICONS_BASE_PATH}/${name}.svg`, { responseType: 'text' });

        source$.pipe(finalize(() => done?.())).subscribe({
            next: (svg) => {
                // Сервер передаёт разметку клиенту — тот не делает повторный запрос
                if (this.serverSource) this.transferState.set(key, svg);
                state.set(this.toSafe(svg));
            },
            // Неудачная загрузка не «залипает»: следующий вызов icon() повторит её
            error: () => this.icons.delete(name),
        });
    }

    /**
     * Единственный bypass вне HtmlSanitizer: SVG — файлы нашей сборки, не ввод
     * пользователя, и после stripSvgActiveContent (без script, foreignObject, on*).
     */
    private toSafe(svg: string): SafeHtml {
        return this.sanitizer.bypassSecurityTrustHtml(stripSvgActiveContent(svg));
    }
}
