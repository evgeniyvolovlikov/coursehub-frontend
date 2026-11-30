import { Signal, effect, signal, untracked } from '@angular/core';

export interface SubmitTrackerOptions {
    /** Идёт ли мутация (input isMutating из стора родителя) */
    readonly pending: Signal<boolean>;
    /** Ошибка последней мутации (input error из стора родителя) */
    readonly error: Signal<string | null>;
    /** Вызывается после успешного сохранения (обычно — закрыть модалку) */
    readonly onSuccess: () => void;
}

export interface SubmitTracker {
    /** Ошибка неудачного сохранения для показа в форме */
    readonly saveError: Signal<string | null>;
    /** Вызвать непосредственно перед emit(create|update) */
    begin(): void;
    /** Сбросить ожидание (закрытие модалки, отмена) */
    reset(): void;
}

/**
 * DRY: этот конечный автомат был скопирован в 4 модалки (section, course-section,
 * category, lesson). Dumb-модалка не владеет запросом — она видит только pending/error
 * родителя и должна понять: «мой submit завершился успехом или ошибкой».
 *
 * Состояния: idle → awaiting (после begin) → started (pending стал true) →
 * (pending стал false) → success | error.
 * Вызывать в контексте внедрения (конструктор/инициализатор поля).
 */
export function createSubmitTracker(options: SubmitTrackerOptions): SubmitTracker {
    const saveError = signal<string | null>(null);
    let awaiting = false;
    let started = false;

    const reset = (): void => {
        awaiting = false;
        started = false;
        saveError.set(null);
    };

    effect(() => {
        const pending = options.pending();
        const error = options.error();

        untracked(() => {
            if (!awaiting) return;
            if (pending) {
                started = true;
                return;
            }
            if (!started) return; // родитель ещё не начал запрос

            awaiting = false;
            started = false;

            if (error) {
                saveError.set(error);
            } else {
                options.onSuccess();
            }
        });
    });

    return {
        saveError: saveError.asReadonly(),
        begin: () => {
            saveError.set(null);
            awaiting = true;
            started = false;
        },
        reset,
    };
}
