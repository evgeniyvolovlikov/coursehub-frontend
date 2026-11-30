import { Injectable, WritableSignal, computed, inject, signal } from '@angular/core';

import { Observable, finalize, tap } from 'rxjs';

import { getErrorMessage } from '@shared/api/api-error';
import { CommentThread, LessonComment, RemoveCommentResult } from '@shared/api/contracts';
import { createLatestRequest, createMutationState } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { CommentApiService } from '../api/comment-api.service';
import {
    addReply,
    appendReplies,
    appendThreads,
    applyRemoval,
    findComment,
    mergeThread,
    patchLike,
    prependThread,
    replaceComment,
} from './comment-feed';

/**
 * Лента комментариев одного урока. Не root: провайдится на компоненте блока комментариев.
 *
 * Мутации возвращают Observable: вызывающий очищает форму по успеху и показывает ошибку
 * сам (тост), а лента обновляется здесь — ответом сервера, без перезагрузки страницы.
 * Лайк оптимистичный, как у урока: при ошибке откатывается.
 */
@Injectable()
export class CommentFeedStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(CommentApiService);

    private readonly lessonIdState = signal<string | null>(null);
    private readonly threadsState = signal<CommentThread[]>([]);
    private readonly nextCursorState = signal<string | null>(null);
    private readonly loadErrorState = signal<string | null>(null);
    private readonly loadedState = signal(false);
    /** Корни, у которых сейчас грузятся «Ещё ответы» */
    private readonly repliesLoadingState = signal<ReadonlySet<string>>(new Set());
    /** Комментарии с запросом в полёте: их кнопки блокируются */
    private readonly busyState = signal<ReadonlySet<string>>(new Set());

    private readonly firstPage = createLatestRequest();
    private readonly morePage = createLatestRequest();
    private readonly mutation = createMutationState();

    readonly threads = this.threadsState.asReadonly();
    readonly hasMore = computed(() => this.nextCursorState() !== null);
    readonly isLoading = this.firstPage.loading;
    readonly isLoadingMore = this.morePage.loading;
    readonly isLoaded = this.loadedState.asReadonly();
    readonly loadError = this.loadErrorState.asReadonly();
    readonly isSubmitting = this.mutation.pending;
    readonly isEmpty = computed(() => this.loadedState() && this.threadsState().length === 0);

    isBusy(id: string): boolean {
        return this.busyState().has(id);
    }

    isLoadingReplies(rootId: string): boolean {
        return this.repliesLoadingState().has(rootId);
    }

    /** Первая страница; смена урока сбрасывает ленту и отменяет запросы прошлого урока */
    load(lessonId: string): void {
        if (this.lessonIdState() !== lessonId) {
            this.threadsState.set([]);
            this.nextCursorState.set(null);
            this.loadedState.set(false);
            this.morePage.cancel();
        }
        this.lessonIdState.set(lessonId);
        this.loadErrorState.set(null);

        this.firstPage.run(this.api.listLessonComments(lessonId, null), {
            next: (page) => {
                this.threadsState.set(page.items);
                this.nextCursorState.set(page.nextCursor);
                this.loadedState.set(true);
            },
            error: (err: unknown) =>
                this.loadErrorState.set(
                    getErrorMessage(err, this.translate('comments.errors.load')),
                ),
        });
    }

    loadMore(): void {
        const lessonId = this.lessonIdState();
        const cursor = this.nextCursorState();
        if (!lessonId || !cursor || this.morePage.loading()) return;

        this.morePage.run(this.api.listLessonComments(lessonId, cursor), {
            next: (page) => {
                this.threadsState.update((threads) => appendThreads(threads, page.items));
                this.nextCursorState.set(page.nextCursor);
            },
            error: (err: unknown) =>
                this.loadErrorState.set(
                    getErrorMessage(err, this.translate('comments.errors.load')),
                ),
        });
    }

    loadReplies(rootId: string): Observable<unknown> | null {
        const thread = this.threadsState().find((item) => item.id === rootId);
        if (!thread?.repliesCursor || this.isLoadingReplies(rootId)) return null;

        this.toggleIn(this.repliesLoadingState, rootId, true);
        return this.api.listReplies(rootId, thread.repliesCursor).pipe(
            tap((page) =>
                this.threadsState.update((threads) =>
                    appendReplies(threads, rootId, page.items, page.nextCursor),
                ),
            ),
            finalize(() => this.toggleIn(this.repliesLoadingState, rootId, false)),
        );
    }

    /** Ветка комментария из уведомления: он может быть не на первой странице ленты */
    loadThread(commentId: string): Observable<CommentThread> {
        return this.api
            .getThread(commentId)
            .pipe(tap((thread) => this.threadsState.update((t) => mergeThread(t, thread))));
    }

    create(body: string): Observable<LessonComment> | null {
        const lessonId = this.lessonIdState();
        if (!lessonId) return null;
        return this.mutation.track(
            this.api
                .create(lessonId, body)
                .pipe(tap((comment) => this.threadsState.update((t) => prependThread(t, comment)))),
            this.translate('comments.errors.send'),
        );
    }

    reply(targetId: string, body: string): Observable<LessonComment> {
        return this.trackBusy(
            targetId,
            this.api
                .reply(targetId, body)
                .pipe(tap((reply) => this.threadsState.update((t) => addReply(t, reply)))),
            this.translate('comments.errors.reply'),
        );
    }

    edit(id: string, body: string): Observable<LessonComment> {
        return this.trackBusy(
            id,
            this.api
                .edit(id, body)
                .pipe(
                    tap((comment) => this.threadsState.update((t) => replaceComment(t, comment))),
                ),
            this.translate('comments.errors.save'),
        );
    }

    remove(id: string): Observable<RemoveCommentResult> {
        return this.trackBusy(
            id,
            this.api
                .remove(id)
                .pipe(
                    tap((result) => this.threadsState.update((t) => applyRemoval(t, id, result))),
                ),
            this.translate('comments.errors.delete'),
        );
    }

    restore(id: string): Observable<LessonComment> {
        return this.trackBusy(
            id,
            this.api
                .restore(id)
                .pipe(
                    tap((comment) => this.threadsState.update((t) => replaceComment(t, comment))),
                ),
            this.translate('comments.errors.restore'),
        );
    }

    /** Оптимистично; повторный клик, пока запрос в полёте, игнорируется */
    toggleLike(id: string): Observable<unknown> | null {
        const before = findComment(this.threadsState(), id);
        if (!before || this.isBusy(id)) return null;

        const liked = !before.likedByMe;
        const previous = { likesCount: before.likesCount, likedByMe: before.likedByMe };
        this.threadsState.update((t) =>
            patchLike(t, id, {
                likedByMe: liked,
                likesCount: Math.max(0, before.likesCount + (liked ? 1 : -1)),
            }),
        );

        this.toggleIn(this.busyState, id, true);
        return this.api.setLike(id, liked).pipe(
            tap({
                next: (summary) => this.threadsState.update((t) => patchLike(t, id, summary)),
                error: () => this.threadsState.update((t) => patchLike(t, id, previous)),
            }),
            finalize(() => this.toggleIn(this.busyState, id, false)),
        );
    }

    private trackBusy<T>(id: string, source$: Observable<T>, fallback: string): Observable<T> {
        this.toggleIn(this.busyState, id, true);
        return this.mutation
            .track(source$, fallback)
            .pipe(finalize(() => this.toggleIn(this.busyState, id, false)));
    }

    private toggleIn(
        state: WritableSignal<ReadonlySet<string>>,
        id: string,
        present: boolean,
    ): void {
        state.update((set) => {
            const next = new Set(set);
            if (present) next.add(id);
            else next.delete(id);
            return next;
        });
    }
}
