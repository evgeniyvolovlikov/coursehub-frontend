import { AbstractControl } from '@angular/forms';

const FOCUSABLE = 'input, textarea, select, button, [tabindex]';

/**
 * Показывает все ошибки формы и ставит фокус на первое невалидное поле.
 * Вызывается при попытке отправить невалидную форму: кнопка отправки остаётся доступной,
 * чтобы пользователь видел, чего не хватает.
 *
 * Форму в DOM находим по элементу в фокусе (кнопка отправки или поле) либо берём переданную.
 */
export function revealInvalid(form: AbstractControl, formElement?: Element | null): void {
    form.markAllAsTouched();

    const scope = formElement ?? (document.activeElement as HTMLElement | null)?.closest('form');
    const invalid = scope?.querySelector<HTMLElement>('[formcontrolname].ng-invalid');
    if (!invalid) {
        return;
    }

    const target = invalid.matches(FOCUSABLE)
        ? invalid
        : invalid.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus();
}
