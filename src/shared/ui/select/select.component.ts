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

/** Опция селекта: value — строковый id, label — отображаемое название */
export interface SelectOption {
    readonly value: string;
    readonly label: string;
    readonly disabled?: boolean;
}

/** Группа опций (optgroup) — для категорий, сгруппированных по секциям */
export interface SelectOptionGroup {
    readonly label: string;
    readonly options: SelectOption[];
}

@Component({
    selector: 'app-select',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    styleUrl: './select.component.scss',
    templateUrl: './select.component.html',
})
export class SelectComponent implements ControlValueAccessor, DoCheck {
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
    readonly options = input<SelectOption[]>([]);
    readonly groups = input<SelectOptionGroup[]>([]);
    readonly errorMessage = input<string>('');
    readonly id = input<string>(uniqueId('select'));

    /** null — placeholder; строка — выбранная опция */
    readonly value = signal<string | null>(null);
    readonly isDisabled = signal<boolean>(false);

    /** '' удобно для сравнения с value="" placeholder-опции */
    protected readonly normalizedValue = computed(() => this.value() ?? '');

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
            ? resolveErrorText(this.controlState.state().errors, this.translate, {
                  required: 'validation.requiredSelect',
              })
            : '';
    });

    private onChange: (value: string | null) => void = noop;
    private onTouched: () => void = noop;

    ngDoCheck(): void {
        this.controlState.sync();
    }

    protected onSelectChange(event: Event): void {
        const target = event.target as HTMLSelectElement;
        const value = target.value === '' ? null : target.value;

        this.value.set(value);
        this.onChange(value);
        this.controlState.sync();
    }

    protected onBlur(): void {
        this.onTouched();
        this.controlState.sync();
    }

    writeValue(value: string | null): void {
        this.value.set(value ?? null);
    }

    registerOnChange(fn: (value: string | null) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.isDisabled.set(isDisabled);
    }
}
