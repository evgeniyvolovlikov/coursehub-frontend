import { DestroyRef, Signal, afterNextRender, inject, signal } from '@angular/core';
import { AbstractControl, NgControl, ValidationErrors, Validators } from '@angular/forms';

import { Subscription } from 'rxjs';

export interface ControlState {
    readonly touched: boolean;
    readonly invalid: boolean;
    readonly required: boolean;
    readonly errors: ValidationErrors | null;
}

export interface ControlStateTracker {
    readonly state: Signal<ControlState>;
    /** Подтянуть актуальное состояние контрола. Безопасно вызывать сколько угодно раз. */
    sync(): void;
}

const INITIAL_STATE: ControlState = {
    touched: false,
    invalid: false,
    required: false,
    errors: null,
};

/**
 * Отражает состояние привязанного к компоненту контрола (touched / invalid / required / errors)
 * в сигнале, чтобы OnPush-компонент перерисовывался при любых его изменениях.
 *
 * Источники обновления:
 * - `control.events`: значение, статус и touched (в том числе `markAllAsTouched()` при сабмите;
 *   `statusChanges` на смену touched не срабатывает);
 * - `sync()` из `ngDoCheck()` компонента: контрол у `formControlName` появляется уже после
 *   конструктора и `ngOnInit()` компонента, а также может быть заменён на другой экземпляр;
 * - один вызов после первого рендера: чтобы отметка «обязательное поле» была видна сразу.
 *
 * Вызывать только в контексте внедрения (конструктор или инициализатор поля компонента).
 */
export function trackControlState(ngControl: NgControl | null): ControlStateTracker {
    const state = signal<ControlState>(INITIAL_STATE);
    let control: AbstractControl | null = null;
    let subscription: Subscription | null = null;

    const read = (): void => {
        const next: ControlState = control
            ? {
                  touched: control.touched,
                  invalid: control.invalid,
                  required: control.hasValidator(Validators.required),
                  errors: control.errors,
              }
            : INITIAL_STATE;
        const prev = state();

        if (
            prev.touched !== next.touched ||
            prev.invalid !== next.invalid ||
            prev.required !== next.required ||
            prev.errors !== next.errors
        ) {
            state.set(next);
        }
    };

    const sync = (): void => {
        const current = ngControl?.control ?? null;

        if (current !== control) {
            subscription?.unsubscribe();
            control = current;
            subscription = control ? control.events.subscribe(read) : null;
        }

        read();
    };

    inject(DestroyRef).onDestroy(() => subscription?.unsubscribe());
    afterNextRender(sync);

    return { state: state.asReadonly(), sync };
}
