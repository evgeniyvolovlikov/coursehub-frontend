import { TestBed } from '@angular/core/testing';

import { TranslocoService } from '@jsverse/transloco';

import type { TranslateFn } from '@shared/i18n';

/**
 * TranslateFn поверх русского словаря из test-providers.ts: спеки чистых функций
 * проверяют настоящий текст (с ICU-плюрализацией), а не ключи.
 */
export function testTranslate(): TranslateFn {
    const transloco = TestBed.inject(TranslocoService);
    return (key, params) => transloco.translate(key, params);
}
