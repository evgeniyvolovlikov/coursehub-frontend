/** Форматтеры для словарей лендинга. Intl, а не DecimalPipe: не нужно регистрировать локали. */

/** 2.5 → «2,5» (ru) / «2.5» (en, zh) */
export const createDecimalFormat = (locale: string) => {
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    return (value: number): string => format.format(value);
};

/** 1800 → «1 800 ₽» (ru) / «₽1,800» (en, zh): цены студий в мокапе — в рублях */
export const createRubFormat = (locale: string) => {
    const format = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'RUB',
        currencyDisplay: 'narrowSymbol',
        maximumFractionDigits: 0,
    });
    return (value: number): string => format.format(value);
};

const pluralRules = new Intl.PluralRules('ru-RU');

/**
 * Русские формы множественного числа: pluralRu(172, ['урок', 'урока', 'уроков']) → «урока».
 * Для дробных (2,5 часа) Intl вернёт 'other' — подставится форма «few» по смыслу.
 */
export const pluralRu = (
    value: number,
    [one, few, many]: readonly [string, string, string],
): string => {
    switch (pluralRules.select(value)) {
        case 'one':
            return one;
        case 'few':
            return few;
        case 'many':
            return many;
        default:
            return few;
    }
};

/** Английский: 1 lesson / 2 lessons. Дробное 1.5 — тоже множественное */
export const pluralEn = (value: number, one: string, other: string): string =>
    value === 1 ? one : other;
