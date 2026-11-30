import {
    ChangeDetectionStrategy,
    Component,
    DoCheck,
    computed,
    inject,
    input,
    signal,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';

import { injectTranslate } from '../../i18n';
import { resolveErrorText } from '../../utils/lib/control-errors';
import { trackControlState } from '../../utils/lib/control-state';
import { noop } from '../../utils/lib/noop';
import { uniqueId } from '../../utils/lib/unique-id';

@Component({
    selector: 'app-textarea',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    styleUrl: './textarea.component.scss',
    templateUrl: './textarea.component.html',
})
export class TextareaComponent implements ControlValueAccessor, DoCheck {
    /** Перевод с подпиской на язык: errorText пересчитается при смене языка */
    private readonly translate = injectTranslate();
    public readonly ngControl = inject(NgControl, { self: true, optional: true });

    private readonly controlState = trackControlState(this.ngControl);

    constructor() {
        if (this.ngControl) {
            this.ngControl.valueAccessor = this;
        }
    }

    readonly label = input<string>();
    readonly placeholder = input<string>('');
    readonly rows = input<number>(4);
    readonly monospace = input<boolean>(false);

    readonly errorMessage = input<string>('');
    readonly id = input<string>(uniqueId('textarea'));

    readonly value = signal<string>('');
    readonly isDisabled = signal<boolean>(false);

    readonly hasError = computed(() => {
        const { invalid, touched } = this.controlState.state();
        return invalid && touched;
    });

    /** Ошибка контрола (после touched) или ошибка, заданная снаружи через errorMessage */
    protected readonly showError = computed(() => this.hasError() || !!this.errorMessage());

    protected readonly isRequired = computed(() => this.controlState.state().required);

    readonly errorText = computed(() => {
        if (this.errorMessage()) {
            return this.errorMessage();
        }
        return this.hasError()
            ? resolveErrorText(this.controlState.state().errors, this.translate)
            : '';
    });

    private onChange: (value: string) => void = noop;
    private onTouched: () => void = noop;

    ngDoCheck(): void {
        this.controlState.sync();
    }

    protected onInput(event: Event): void {
        const target = event.target as HTMLTextAreaElement;
        this.value.set(target.value);
        this.onChange(target.value);
        this.controlState.sync();
    }

    protected onBlur(): void {
        this.onTouched();
        this.controlState.sync();
    }

    writeValue(value: string | null): void {
        this.value.set(value ?? '');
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
}
