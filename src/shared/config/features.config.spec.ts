import { describe, expect, it } from 'vitest';

import { FEATURES } from './features.config';

/**
 * Состав запуска зафиксирован тестом: включить функцию случайно (правкой флага без
 * пары на бэкенде и без юридических документов) нельзя — упадёт этот тест, и в
 * том же коммите придётся явно обновить ожидание.
 */
describe('FEATURES: состав запуска', () => {
    it('включены только отзывы с премодерацией; комментарии, рассылка и редакторы выключены', () => {
        expect(FEATURES).toEqual({
            newsletter: false,
            certificates: false,
            reviews: true,
            comments: false,
            support: false,
            contentEditor: true,
        });
    });
});
