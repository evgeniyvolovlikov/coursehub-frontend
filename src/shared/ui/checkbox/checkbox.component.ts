/* eslint-disable @typescript-eslint/no-empty-function */
import {
    ChangeDetectionStrategy,
    Component,
    booleanAttribute,
    computed,
    forwardRef,
    input,
    model,
    signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { uniqueId } from '../../../shared/utils/lib/unique-id';

@Component({
    selector: 'app-checkbox',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './checkbox.component.html',
    styleUrl: './checkbox.component.scss',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => CheckboxComponent),
            multi: true,
        },
    ],
})
export class CheckboxComponent implements ControlValueAccessor {
    readonly checked = model(false);
    readonly disabled = input(false, { transform: booleanAttribute });

    readonly id = input<string>(uniqueId('checkbox'));

    private readonly disabledFromForm = signal(false);
    private onChange: (value: boolean) => void = () => {};
    private onTouched: () => void = () => {};

    /** disabled из инпута ИЛИ из реактивной формы */
    readonly isDisabled = computed(() => this.disabled() || this.disabledFromForm());

    protected handleInput(event: Event): void {
        const checked = (event.target as HTMLInputElement).checked;
        this.checked.set(checked);
        this.onChange(checked);
        this.onTouched();
    }

    protected handleBlur(): void {
        this.onTouched();
    }

    writeValue(value: boolean | null): void {
        this.checked.set(value === true);
    }

    registerOnChange(fn: (value: boolean) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabledFromForm.set(isDisabled);
    }
}
