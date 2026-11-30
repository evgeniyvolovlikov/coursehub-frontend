import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Observable } from 'rxjs';

import { getErrorMessage } from '@shared/api/api-error';
import { EngagementSummary, EngagementTarget } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { EngagementApiService } from '../api/engagement-api.service';
import { LessonWatch, isLessonWatchQualified } from './view-rule';

interface TargetRef {
    target: EngagementTarget;
    id: string;
}

/**
 * Счётчики и лайк одного объекта (урок или статья). Не root: провайдится на компоненте,
 * который показывает панель, — у видео и у статьи в справочнике свои экземпляры.
 *
 * Лайк оптимистичный: сердечко и счётчик меняются сразу, затем приходят значения сервера.
 * Ошибка — откат к прежнему состоянию. Пока запрос в полёте, новые клики игнорируются:
 * двойной клик не превращается в «лайк + снятие лайка».
 *
 * Просмотр отправляется не больше одного раза на объект за жизнь стора: у админа сервер
 * его не пишет (viewedByMe остаётся false), и без этой отметки запрос уходил бы каждую
 * секунду воспроизведения. Ошибка просмотра не показывается: это фоновая метрика.
 */
@Injectable()
export class EngagementStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(EngagementApiService);
    private readonly destroyRef = inject(DestroyRef);

    private readonly targetState = signal<TargetRef | null>(null);
    private readonly summaryState = signal<EngagementSummary | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly likePendingState = signal(false);
    private readonly request = createLatestRequest();
    /** «LESSON:id» — просмотр уже отправлен */
    private readonly sentViews = new Set<string>();

    readonly summary = this.summaryState.asReadonly();
    readonly error = this.errorState.asReadonly();
    readonly isLoading = this.request.loading;
    readonly isLikePending = this.likePendingState.asReadonly();

    /** Загрузить счётчики объекта; при смене объекта прежние сбрасываются */
    load(target: EngagementTarget, id: string): void {
        const current = this.targetState();
        if (current?.target !== target || current.id !== id) this.summaryState.set(null);
        this.targetState.set({ target, id });
        this.errorState.set(null);

        this.request.run(this.api.getSummary(target, id), {
            next: (summary) => this.summaryState.set(summary),
            // Счётчики — второстепенная информация: без них страница работает, ошибку не кричим
            error: () => this.summaryState.set(null),
        });
    }

    toggleLike(): void {
        const ref = this.targetState();
        const before = this.summaryState();
        if (!ref || !before || this.likePendingState()) return;

        const liked = !before.likedByMe;
        this.likePendingState.set(true);
        this.errorState.set(null);
        this.summaryState.set({
            ...before,
            likedByMe: liked,
            likesCount: Math.max(0, before.likesCount + (liked ? 1 : -1)),
        });

        const isSameTarget = (): boolean => {
            const now = this.targetState();
            return now?.target === ref.target && now.id === ref.id;
        };

        this.api
            .setLike(ref.target, ref.id, liked)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (summary) => {
                    this.likePendingState.set(false);
                    if (isSameTarget()) this.summaryState.set(summary);
                },
                error: (err: unknown) => {
                    this.likePendingState.set(false);
                    if (!isSameTarget()) return;
                    this.summaryState.set(before);
                    this.errorState.set(
                        getErrorMessage(err, this.translate('engagement.errors.like')),
                    );
                },
            });
    }

    /** Статья открыта: засчитать просмотр (только вошедшим — решает вызывающий) */
    recordArticleView(): void {
        const ref = this.viewableTarget('ARTICLE');
        if (ref) this.sendView(ref, this.api.recordArticleView(ref.id));
    }

    /** Новый прогресс плеера: порог набран — засчитать просмотр урока */
    reportLessonWatch(watch: LessonWatch): void {
        const ref = this.viewableTarget('LESSON');
        if (!ref || !isLessonWatchQualified(watch)) return;
        this.sendView(
            ref,
            this.api.recordLessonView(ref.id, {
                watchedSeconds: Math.round(watch.watchedSeconds * 10) / 10,
                durationSeconds: watch.durationSeconds,
            }),
        );
    }

    /** Объект нужного типа, счётчики загружены, просмотра ещё нет и он не отправлялся */
    private viewableTarget(target: EngagementTarget): TargetRef | null {
        const ref = this.targetState();
        const summary = this.summaryState();
        if (ref?.target !== target || !summary || summary.viewedByMe) return null;
        return this.sentViews.has(`${ref.target}:${ref.id}`) ? null : ref;
    }

    private sendView(ref: TargetRef, request$: Observable<EngagementSummary>): void {
        this.sentViews.add(`${ref.target}:${ref.id}`);
        request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (summary) => {
                const now = this.targetState();
                if (now?.target === ref.target && now.id === ref.id) {
                    this.summaryState.set(summary);
                }
            },
            error: () => undefined,
        });
    }
}
