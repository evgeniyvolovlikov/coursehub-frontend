import { inject } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';

import { LanguageStore } from './language.store';

/**
 * Перевод ключа основного словаря. Чистые функции (форматтеры, валидация) принимают его
 * параметром: так они не зависят от DI и тестируются с настоящим русским словарём.
 */
export type TranslateFn = (key: string, params?: TranslateParams) => string;

/** Параметры интерполяции и ICU: `{ count: 3, title: 'Signals' }` */
export type TranslateParams = Readonly<Record<string, unknown>>;

/**
 * TranslateFn для компонентов и сторов. Читает сигнал языка, поэтому computed,
 * который переводит через неё, пересчитается при смене языка — без подписок.
 * Ключи основного словаря загружены до первого рендера (provideAppInitializer),
 * поэтому синхронный translate безопасен.
 */
/**
 * Подписи опций (select, панели блоков) хранятся ключами словаря рядом с value;
 * в компонент приходят уже переведёнными. Вызывать внутри computed — пересчёт при смене языка.
 */
export function translateLabels<T extends { readonly label: string }>(
    items: readonly T[],
    translate: TranslateFn,
): T[] {
    return items.map((item) => ({ ...item, label: translate(item.label) }));
}

export function injectTranslate(): TranslateFn {
    const transloco = inject(TranslocoService);
    const language = inject(LanguageStore);
    return (key, params) => {
        language.lang();
        return transloco.translate(key, params);
    };
}
