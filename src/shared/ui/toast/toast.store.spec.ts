import { TestBed } from '@angular/core/testing';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastStore } from './toast.store';

/** Должно совпадать с TOAST_EXIT_MS в toast.store.ts */
const EXIT_MS = 300;

/**
 * Smoke-тест с TestBed: проверяет, что providersFile подключён (zoneless + ENVIRONMENT)
 * и fake timers Vitest работают с сигналами — без fakeAsync и zone.js.
 */
describe('ToastStore', () => {
    let store: ToastStore;

    beforeEach(() => {
        vi.useFakeTimers();
        store = TestBed.inject(ToastStore);
    });

    it('показывает тост и скрывает его по таймеру с exit-анимацией', () => {
        store.success('Сохранено', 1000);
        expect(store.toasts()).toHaveLength(1);

        vi.advanceTimersByTime(1000);
        const [toast] = store.toasts();
        expect(toast).toBeDefined();
        expect(store.isLeaving(toast!.id)).toBe(true);

        vi.advanceTimersByTime(EXIT_MS);
        expect(store.toasts()).toHaveLength(0);
    });

    it('duration = 0 — тост не исчезает сам', () => {
        store.error('Ошибка', 0);
        vi.advanceTimersByTime(60_000);
        expect(store.toasts()).toHaveLength(1);
    });

    it('повторный dismiss во время анимации не ломает список', () => {
        store.info('Привет', 0);
        const [toast] = store.toasts();

        store.dismiss(toast!.id);
        store.dismiss(toast!.id);
        vi.advanceTimersByTime(EXIT_MS);

        expect(store.toasts()).toHaveLength(0);
    });

    it('clear() снимает все таймеры и очищает список', () => {
        store.warning('A', 1000);
        store.warning('B', 1000);
        store.clear();

        vi.advanceTimersByTime(10_000);
        expect(store.toasts()).toHaveLength(0);
        expect(vi.getTimerCount()).toBe(0);
    });
});
