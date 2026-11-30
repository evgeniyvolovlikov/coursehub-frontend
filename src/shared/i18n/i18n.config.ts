import type { Translation } from '@jsverse/transloco';

/**
 * Все языки, для которых есть словари: тип Lang, данные локалей, форматирование.
 * Переводы en/zh не удаляются — на старте они просто не включены (ENABLED_LANGS).
 */
export const LANGS = ['ru', 'en', 'zh'] as const;
export type Lang = (typeof LANGS)[number];

/**
 * Языки, доступные пользователю. На старте — только русский: переключатель скрыт,
 * сохранённый ранее en/zh и язык браузера игнорируются. Вернуть языки — дописать сюда
 * 'en', 'zh' (порядок = порядок в переключателе).
 */
export const ENABLED_LANGS: readonly Lang[] = ['ru'];

export const DEFAULT_LANG: Lang = 'ru';

export interface LangMeta {
    /** Название на самом языке (эндоним) — его не переводят */
    readonly label: string;
    /** Короткая подпись для кнопки переключателя */
    readonly shortLabel: string;
    /** Флаг из public/flags. Язык ≠ страна: для английского выбран британский флаг */
    readonly flagUrl: string;
}

export const LANG_META: Readonly<Record<Lang, LangMeta>> = {
    ru: { label: 'Русский', shortLabel: 'RU', flagUrl: '/icons/ru.svg' },
    en: { label: 'English', shortLabel: 'EN', flagUrl: '/icons/gb.svg' },
    zh: { label: '中文', shortLabel: '中文', flagUrl: '/icons/cn.svg' },
};

export interface LangOption extends LangMeta {
    readonly code: Lang;
}

/** Пункты переключателя — только включённые языки */
export const LANG_OPTIONS: readonly LangOption[] = ENABLED_LANGS.map((code) => ({
    code,
    ...LANG_META[code],
}));

export const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang);

/** Язык есть и включён: только такой можно выбрать, сохранить или взять из браузера */
export const isEnabledLang = (value: unknown): value is Lang =>
    isLang(value) && ENABLED_LANGS.includes(value);

/**
 * Словари загружаются динамическим import(), а не HTTP из public/:
 * сборщик кладёт каждый язык в отдельный чанк с хэшем в имени — после деплоя
 * браузер не покажет устаревший перевод из кэша, а грузится только активный язык.
 */
export type TranslationImports = Readonly<Record<Lang, () => Promise<{ default: Translation }>>>;
