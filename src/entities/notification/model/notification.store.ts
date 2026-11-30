import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { getErrorMessage } from '@shared/api/api-error';
import { AppNotification } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { NotificationApiService } from '../api/notification-api.service';

/** Больше «99+» на значке не показываем */
export const UNREAD_BADGE_MAX = 99;

/**
 * Уведомления текущего пользователя: число на колокольчике и список в панели.
 * Root: колокольчик в шапке живёт всё время, а счётчик нужен на любой странице.
 * Опрашивать счётчик и сбрасывать при выходе — задача фичи колокольчика, стор только
 * хранит состояние. Отметка «прочитано» оптимистичная: точку убираем сразу, число
 * приходит с сервера.
 */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(NotificationApiService);
    private readonly destroyRef = inject(DestroyRef);

    private readonly unreadCountState = signal(0);
    private readonly itemsState = signal<AppNotification[]>([]);
    private readonly nextCursorState = signal<string | null>(null);
    private readonly loadedState = signal(false);
    private readonly errorState = signal<string | null>(null);

    private readonly countRequest = createLatestRequest();
    private readonly listRequest = createLatestRequest();
    private readonly moreRequest = createLatestRequest();

    readonly unreadCount = this.unreadCountState.asReadonly();
    readonly items = this.itemsState.asReadonly();
    readonly isLoading = this.listRequest.loading;
    readonly isLoadingMore = this.moreRequest.loading;
    readonly isLoaded = this.loadedState.asReadonly();
    readonly error = this.errorState.asReadonly();
    readonly hasMore = computed(() => this.nextCursorState() !== null);
    readonly badge = computed(() => {
        const count = this.unreadCountState();
        if (count === 0) return null;
        return count > UNREAD_BADGE_MAX ? `${UNREAD_BADGE_MAX}+` : String(count);
    });

    /** Фоновый опрос: ошибка сети не трогает значок и не показывается */
    refreshCount(): void {
        this.countRequest.run(this.api.unreadCount(), {
            next: ({ unreadCount }) => this.unreadCountState.set(unreadCount),
            error: () => undefined,
        });
    }

    /** Первая страница — при каждом открытии панели: там могли появиться новые */
    loadList(): void {
        this.errorState.set(null);
        this.moreRequest.cancel();
        this.listRequest.run(this.api.list(null), {
            next: (page) => {
                this.itemsState.set(page.items);
                this.nextCursorState.set(page.nextCursor);
                this.loadedState.set(true);
            },
            error: (err: unknown) =>
                this.errorState.set(
                    getErrorMessage(err, this.translate('notifications.errors.load')),
                ),
        });
    }

    loadMore(): void {
        const cursor = this.nextCursorState();
        if (!cursor || this.moreRequest.loading()) return;
        this.moreRequest.run(this.api.list(cursor), {
            next: (page) => {
                const known = new Set(this.itemsState().map((item) => item.id));
                this.itemsState.update((items) => [
                    ...items,
                    ...page.items.filter((item) => !known.has(item.id)),
                ]);
                this.nextCursorState.set(page.nextCursor);
            },
            error: (err: unknown) =>
                this.errorState.set(
                    getErrorMessage(err, this.translate('notifications.errors.load')),
                ),
        });
    }

    markRead(id: string): void {
        const target = this.itemsState().find((item) => item.id === id);
        if (!target || target.isRead) return;

        this.itemsState.update((items) =>
            items.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
        );
        this.unreadCountState.update((count) => Math.max(0, count - 1));
        this.api
            .markRead(id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: ({ unreadCount }) => this.unreadCountState.set(unreadCount),
                // Не вышло — при следующем опросе число вернётся к правде
                error: () => undefined,
            });
    }

    markAllRead(): void {
        if (this.unreadCountState() === 0) return;
        this.itemsState.update((items) => items.map((item) => ({ ...item, isRead: true })));
        this.unreadCountState.set(0);
        this.api
            .markAllRead()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: ({ unreadCount }) => this.unreadCountState.set(unreadCount),
                error: () => this.refreshCount(),
            });
    }

    /** Выход из аккаунта: чужие уведомления на экране не остаются */
    reset(): void {
        this.countRequest.cancel();
        this.listRequest.cancel();
        this.moreRequest.cancel();
        this.unreadCountState.set(0);
        this.itemsState.set([]);
        this.nextCursorState.set(null);
        this.loadedState.set(false);
        this.errorState.set(null);
    }
}
