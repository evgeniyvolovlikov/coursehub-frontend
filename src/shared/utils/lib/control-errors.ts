import { ValidationErrors } from '@angular/forms';

import type { TranslateFn } from '../../i18n';

/** Ключ словаря или функция объекта ошибки → ключ и параметры перевода */
type ErrorMessage = string | ((error: unknown) => ErrorText);

interface ErrorText {
    readonly key: string;
    readonly params?: Readonly<Record<string, unknown>>;
}

/** Ключи словаря по ключу валидатора; значение — ключ или функция от объекта ошибки */
export type ErrorMessages = Readonly<Partial<Record<string, ErrorMessage>>>;

interface LengthError {
    readonly requiredLength: number;
}
interface BoundError {
    readonly min?: number;
    readonly max?: number;
}

export const FALLBACK_ERROR_KEY = 'validation.fallback';

/** Порядок ключей задаёт приоритет: при нескольких ошибках показывается первая найденная */
const DEFAULT_MESSAGES: ErrorMessages = {
    required: 'validation.required',
    email: 'validation.email',
    minlength: (error) => ({
        key: 'validation.minlength',
        params: { n: (error as LengthError).requiredLength },
    }),
    maxlength: (error) => ({
        key: 'validation.maxlength',
        params: { n: (error as LengthError).requiredLength },
    }),
    min: (error) => ({ key: 'validation.min', params: { n: (error as BoundError).min } }),
    max: (error) => ({ key: 'validation.max', params: { n: (error as BoundError).max } }),
    pattern: 'validation.pattern',
    reserved: 'validation.reserved',
    maxItems: (error) => ({ key: 'validation.maxItems', params: { n: (error as BoundError).max } }),
    maxItemLength: (error) => ({
        key: 'validation.maxItemLength',
        params: { n: (error as BoundError).max },
    }),
};

/**
 * Текст ошибки для набора ошибок контрола на языке интерфейса. Переопределения
 * (например, другой ключ для required) заменяют стандартные, сохраняя их приоритет;
 * ключи, которых нет в стандартных, идут после них.
 */
export function resolveErrorText(
    errors: ValidationErrors | null,
    translate: TranslateFn,
    overrides: ErrorMessages = {},
): string {
    if (!errors) {
        return '';
    }

    const messages: ErrorMessages = { ...DEFAULT_MESSAGES, ...overrides };

    for (const [validator, message] of Object.entries(messages)) {
        const error: unknown = errors[validator];
        if (!error || message === undefined) {
            continue;
        }
        const text = typeof message === 'function' ? message(error) : { key: message };
        return translate(text.key, text.params);
    }

    return translate(FALLBACK_ERROR_KEY);
}
