import {
    ChangeDetectionStrategy,
    Component,
    DoCheck,
    booleanAttribute,
    computed,
    inject,
    input,
    signal,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { injectTranslate } from '../../i18n';
import { resolveErrorText } from '../../utils/lib/control-errors';
import { trackControlState } from '../../utils/lib/control-state';
import { noop } from '../../utils/lib/noop';
import { uniqueId } from '../../utils/lib/unique-id';
import { IconComponent } from '../icon';

@Component({
    selector: 'app-input',
    standalone: true,
    templateUrl: './input.component.html',
    styleUrl: './input.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent, TranslocoPipe],
})
export class InputComponent implements ControlValueAccessor, DoCheck {
    /** Перевод с подпиской на язык: errorText пересчитается при смене языка */
    private readonly translate = injectTranslate();
    public readonly ngControl = inject(NgControl, { self: true, optional: true });

    private readonly controlState = trackControlState(this.ngControl);

    constructor() {
        if (this.ngControl) {
            this.ngControl.valueAccessor = this;
        }
    }

    readonly type = input<'text' | 'password' | 'email' | 'number'>('text');
    readonly label = input<string>('');
    readonly placeholder = input<string>('');
    readonly errorMessage = input<string>('');
    readonly autocomplete = input<string>();
    readonly readonly = input(false, { transform: booleanAttribute });
    readonly id = input<string>(uniqueId('input'));

    readonly value = signal<string>('');
    readonly isDisabled = signal<boolean>(false);
    readonly isPasswordVisible = signal<boolean>(false);

    readonly inputType = computed(() =>
        this.type() === 'password' && this.isPasswordVisible() ? 'text' : this.type(),
    );

    protected readonly hasError = computed(() => {
        const { invalid, touched } = this.controlState.state();
        return invalid && touched;
    });

    /** Ошибка контрола (после touched) или ошибка, заданная снаружи через errorMessage */
    protected readonly showError = computed(() => this.hasError() || !!this.errorMessage());

    protected readonly isRequired = computed(() => this.controlState.state().required);

    protected readonly errorText = computed(() => {
        if (this.errorMessage()) {
            return this.errorMessage();
        }
        return this.hasError()
            ? resolveErrorText(this.controlState.state().errors, this.translate)
            : '';
    });

    protected readonly describedById = computed(() =>
        this.errorText() ? `${this.id()}-error` : null,
    );

    private onChange: (value: string) => void = noop;
    private onTouched: () => void = noop;

    ngDoCheck(): void {
        this.controlState.sync();
    }

    writeValue(val: string | null): void {
        this.value.set(val ?? '');
    }

    registerOnChange(fn: (value: string) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.isDisabled.set(isDisabled);
    }

    protected onInput(event: Event): void {
        const newValue = (event.target as HTMLInputElement).value;
        this.value.set(newValue);
        this.onChange(newValue);
        this.controlState.sync();
    }

    protected onBlur(): void {
        this.onTouched();
        this.controlState.sync();
    }

    protected togglePasswordVisibility(event: MouseEvent): void {
        event.stopPropagation();
        if (!this.isDisabled()) {
            this.isPasswordVisible.update((v) => !v);
        }
    }
}
