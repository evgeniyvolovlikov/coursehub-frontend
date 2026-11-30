import { beforeEach, describe, expect, it } from 'vitest';

import { testTranslate } from '../../../testing/translate';
import type { TranslateFn } from '../../i18n';
import { resolveErrorText } from './control-errors';

/**
 * Чистая функция + настоящий русский словарь: проверяет и приоритет ошибок,
 * и ICU-плюрализацию текстов.
 */
describe('resolveErrorText', () => {
    let t: TranslateFn;

    beforeEach(() => {
        t = testTranslate();
    });

    it('возвращает пустую строку, если ошибок нет', () => {
        expect(resolveErrorText(null, t)).toBe('');
    });

    it('учитывает приоритет: required важнее minlength', () => {
        const text = resolveErrorText({ minlength: { requiredLength: 3 }, required: true }, t);
        expect(text).toBe('Поле обязательно для заполнения');
    });

    it('подставляет параметры ошибки в текст с правильной формой слова', () => {
        expect(resolveErrorText({ maxlength: { requiredLength: 255 } }, t)).toBe(
            'Максимальная длина — 255 символов',
        );
        expect(resolveErrorText({ minlength: { requiredLength: 3 } }, t)).toBe(
            'Минимальная длина — 3 символа',
        );
        expect(resolveErrorText({ maxItems: { max: 20, actual: 20 } }, t)).toBe(
            'Не больше 20 элементов',
        );
    });

    it('переопределение заменяет стандартный текст, сохраняя приоритет', () => {
        const text = resolveErrorText({ required: true }, t, {
            required: 'validation.requiredTags',
        });
        expect(text).toBe('Добавьте хотя бы один тег');
    });

    it('для неизвестного валидатора отдаёт запасной текст', () => {
        expect(resolveErrorText({ somethingCustom: true }, t)).toBe('Недопустимое значение');
    });
});
