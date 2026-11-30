import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { host, provideTestIcons, query, queryAll, settle, text } from '../../../testing/ui';
import { ToastComponent } from './toast.component';
import { ToastStore } from './toast.store';

/** Должно совпадать с TOAST_EXIT_MS в toast.store.ts */
const EXIT_MS = 300;

/**
 * Настоящие таймеры, а не vi.useFakeTimers: zoneless-планировщик Angular ставит
 * перерисовку на setTimeout/requestAnimationFrame, и с фейковыми таймерами
 * fixture.whenStable() не дождался бы рендера. Таймеры стора проверяет toast.store.spec.ts.
 */
const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('ToastComponent', () => {
    let fixture: ComponentFixture<ToastComponent>;
    let store: ToastStore;

    const toasts = (): HTMLElement[] => queryAll(host(fixture), '.toast');

    beforeEach(async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        store = TestBed.inject(ToastStore);
        fixture = TestBed.createComponent(ToastComponent);
        await settle(fixture);
    });

    afterEach(() => {
        store.clear();
        fixture.destroy();
    });

    it('без уведомлений контейнера нет', () => {
        expect(host(fixture).querySelector('.toast-container')).toBeNull();
    });

    it('показывает уведомления по порядку в подписанном контейнере', async () => {
        store.success('Сохранено', 0);
        store.info('Новый урок', 0);
        await settle(fixture);

        expect(query(host(fixture), '.toast-container').getAttribute('aria-label')).toBe(
            'Уведомления',
        );
        expect(toasts().map((toast) => text(query(toast, '.toast__message')))).toEqual([
            'Сохранено',
            'Новый урок',
        ]);
    });

    it.each([
        ['success', 'status', 'check'],
        ['info', 'status', 'circle-info-fill'],
        ['warning', 'status', 'triangle-exclamation-fill'],
        ['error', 'alert', 'circle-xmark-fill'],
    ] as const)('%s: role="%s", иконка %s', async (type, role, icon) => {
        store.show('Сообщение', type, 0);
        await settle(fixture);
        const [toast] = toasts();

        expect(toast?.getAttribute('data-type')).toBe(type);
        expect(toast?.getAttribute('role')).toBe(role);
        expect(toast?.querySelector(`.toast__icon svg[data-icon="${icon}"]`)).not.toBeNull();
    });

    it('крестик закрывает уведомление после exit-анимации', async () => {
        store.error('Не удалось отправить', 0);
        await settle(fixture);

        const close = query<HTMLButtonElement>(host(fixture), '.toast__close');
        expect(close.getAttribute('aria-label')).toBe('Закрыть уведомление');

        close.click();
        await settle(fixture);
        expect(toasts()[0]?.classList).toContain('toast--leaving');

        await wait(EXIT_MS + 20);
        await settle(fixture);
        expect(toasts()).toHaveLength(0);
    });

    it('исчезает сам через duration', async () => {
        store.success('Сохранено', 50);
        await settle(fixture);
        expect(toasts()).toHaveLength(1);

        await wait(50 + EXIT_MS + 20);
        await settle(fixture);
        expect(toasts()).toHaveLength(0);
    });
});
