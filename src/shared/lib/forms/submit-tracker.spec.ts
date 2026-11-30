import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SubmitTracker, createSubmitTracker } from './submit-tracker';

/**
 * createSubmitTracker — автомат «ждём результат сохранения» для dumb-модалок
 * (секции, категории, секции курса, уроки). Модалка видит только pending/error родителя
 * и должна закрыться ровно один раз после СВОЕГО успешного запроса.
 */
describe('createSubmitTracker', () => {
    const pending = signal(false);
    const error = signal<string | null>(null);
    const onSuccess = vi.fn();
    let tracker: SubmitTracker;

    /** Изменить сигналы родителя и прогнать effect — как это сделает change detection */
    const parent = (state: { pending?: boolean; error?: string | null }): void => {
        if (state.pending !== undefined) pending.set(state.pending);
        if (state.error !== undefined) error.set(state.error);
        TestBed.tick();
    };

    beforeEach(() => {
        pending.set(false);
        error.set(null);
        onSuccess.mockReset();
        // effect() требует контекст внедрения
        tracker = TestBed.runInInjectionContext(() =>
            createSubmitTracker({ pending, error, onSuccess }),
        );
        TestBed.tick();
    });

    it('успешное сохранение: begin → pending → завершение → onSuccess один раз', () => {
        tracker.begin();
        parent({ pending: true });
        parent({ pending: false });

        expect(onSuccess).toHaveBeenCalledTimes(1);
        expect(tracker.saveError()).toBeNull();

        // Последующие колебания pending (чужие мутации) модалку не закрывают повторно
        parent({ pending: true });
        parent({ pending: false });
        expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    it('ошибка сохранения: модалка остаётся открытой и показывает текст', () => {
        tracker.begin();
        parent({ pending: true });
        parent({ pending: false, error: 'Секция с таким названием уже существует' });

        expect(onSuccess).not.toHaveBeenCalled();
        expect(tracker.saveError()).toBe('Секция с таким названием уже существует');
    });

    it('родитель ещё не начал запрос — ничего не происходит', () => {
        tracker.begin();
        parent({});

        expect(onSuccess).not.toHaveBeenCalled();
        expect(tracker.saveError()).toBeNull();
    });

    it('без begin() чужие мутации родителя игнорируются', () => {
        parent({ pending: true });
        parent({ pending: false, error: 'Ошибка другой операции' });

        expect(onSuccess).not.toHaveBeenCalled();
        expect(tracker.saveError()).toBeNull();
    });

    it('повторная отправка после ошибки сбрасывает текст ошибки', () => {
        tracker.begin();
        parent({ pending: true });
        parent({ pending: false, error: 'Ошибка' });
        expect(tracker.saveError()).toBe('Ошибка');

        tracker.begin();
        expect(tracker.saveError()).toBeNull();

        // Стор сбрасывает ошибку при старте мутации (createMutationState)
        parent({ pending: true, error: null });
        parent({ pending: false });
        expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    it('reset() во время запроса: закрытая модалка не реагирует на его результат', () => {
        tracker.begin();
        parent({ pending: true });
        tracker.reset();
        parent({ pending: false });

        expect(onSuccess).not.toHaveBeenCalled();
    });
});
