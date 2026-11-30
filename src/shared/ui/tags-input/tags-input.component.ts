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

import { TranslocoPipe } from '@jsverse/transloco';

import { injectTranslate } from '../../i18n';
import { resolveErrorText } from '../../utils/lib/control-errors';
import { trackControlState } from '../../utils/lib/control-state';
import { noop } from '../../utils/lib/noop';
import { uniqueId } from '../../utils/lib/unique-id';

@Component({
    selector: 'app-tags-input',
    imports: [TranslocoPipe],
    standalone: true,
    templateUrl: './tags-input.component.html',
    styleUrl: './tags-input.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagsInputComponent implements ControlValueAccessor, DoCheck {
    /** Перевод с подпиской на язык: errorText пересчитается при смене языка */
    private readonly translate = injectTranslate();
    public readonly ngControl = inject(NgControl, { self: true, optional: true });

    private readonly controlState = trackControlState(this.ngControl);

    constructor() {
        if (this.ngControl) {
            this.ngControl.valueAccessor = this;
        }
    }

    readonly label = input<string>('');
    readonly placeholder = input<string>('');
    readonly errorMessage = input<string>('');
    readonly id = input<string>(uniqueId('tags'));

    readonly tags = signal<string[]>([]);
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
            ? resolveErrorText(this.controlState.state().errors, this.translate, {
                  required: 'validation.requiredTags',
              })
            : '';
    });

    private onChange: (value: string[]) => void = noop;
    private onTouched: () => void = noop;

    ngDoCheck(): void {
        this.controlState.sync();
    }

    writeValue(value: string[] | null): void {
        this.tags.set(Array.isArray(value) ? value : []);
    }

    registerOnChange(fn: (value: string[]) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.isDisabled.set(isDisabled);
    }

    onFieldKeydown(event: KeyboardEvent): void {
        if (event.key === 'Enter') {
            event.preventDefault();
            this.commitField(event.target as HTMLInputElement);
            return;
        }

        // Backspace на пустом поле — удалить последний тег
        if (event.key === 'Backspace' && !(event.target as HTMLInputElement).value) {
            this.removeLast();
        }
    }

    onFieldBlur(event: FocusEvent): void {
        this.onTouched();
        this.controlState.sync();
        this.commitField(event.target as HTMLInputElement);
    }

    removeTag(index: number): void {
        const updated = this.tags().filter((_, i) => i !== index);
        this.tags.set(updated);
        this.onChange(updated);
        this.onTouched();
        this.controlState.sync();
    }

    removeLast(): void {
        if (this.tags().length) this.removeTag(this.tags().length - 1);
    }

    private commitField(input: HTMLInputElement): void {
        const value = input.value.trim();
        if (value && !this.tags().includes(value)) {
            // защита от дублей
            const updated = [...this.tags(), value];
            this.tags.set(updated);
            this.onChange(updated);
            this.onTouched();
        }
        input.value = ''; // очистить поле всегда
        this.controlState.sync(); // обновить ошибки валидации
    }
}
