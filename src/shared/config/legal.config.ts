/**
 * Юридические документы сайта: редакция, оператор персональных данных и адреса страниц.
 *
 * LEGAL_VERSION — дата редакции. Меняете текст документа по существу — меняйте и дату:
 * она уходит на сервер при входе (?consent=) и сохраняется в user_consents как
 * доказательство того, какую редакцию согласия принял пользователь, а выбор cookie,
 * сделанный по старой редакции, спрашивается заново.
 *
 * ⚠️ Перед запуском заполнить OPERATOR: значения в [квадратных скобках] видны на
 * страницах /legal/* как есть. Проверка — RELEASE-CHECKLIST.md, раздел «Юридическое».
 */
export const LEGAL_VERSION = '2026-11-08';

/** «8 ноября 2026 г.» — для заголовков документов */
export const LEGAL_VERSION_LABEL = '8 ноября 2026 г.';

export const LEGAL_DOC_IDS = ['privacy', 'consent', 'publication', 'terms', 'cookies'] as const;
export type LegalDocId = (typeof LEGAL_DOC_IDS)[number];

export const isLegalDocId = (value: unknown): value is LegalDocId =>
    LEGAL_DOC_IDS.includes(value as LegalDocId);

/** Оператор персональных данных — тот, кто отвечает за сайт по 152-ФЗ */
export interface LegalOperator {
    /** ФИО полностью или «ИП Иванов Иван Иванович» */
    readonly name: string;
    /** Физическое лицо / индивидуальный предприниматель / самозанятый */
    readonly status: string;
    readonly inn: string;
    /** Только для ИП; для физлица и самозанятого — пустая строка */
    readonly ogrnip: string;
    /** Адрес для письменных обращений (почтовый) */
    readonly postalAddress: string;
    /** Почта поддержки: вопросы, запросы по персональным данным, жалобы на отзывы */
    readonly email: string;
    /** Адрес сайта без «/» в конце */
    readonly siteUrl: string;
    /** Где стоят серверы: провайдер и город (локализация, ч. 5 ст. 18 152-ФЗ) */
    readonly hosting: string;
}

export const OPERATOR: LegalOperator = {
    name: '[ФИО полностью или «ИП Фамилия Имя Отчество»]',
    status: '[физическое лицо / индивидуальный предприниматель / самозанятый]',
    inn: '[ИНН]',
    ogrnip: '[ОГРНИП — только для ИП, иначе оставить пустым]',
    postalAddress: '[почтовый адрес для обращений]',
    email: '[email для обращений]',
    siteUrl: 'https://example.com', // Заменить на домен владельца перед публикацией.
    hosting: '[хостинг-провайдер и город, например «Timeweb Cloud, Москва»]',
};

/** Есть ли незаполненные [поля] — для предупреждения в dev и проверки перед релизом */
export const hasLegalPlaceholders = (operator: LegalOperator = OPERATOR): boolean =>
    Object.values(operator).some((value) => /\[[^\]]+\]/.test(value));
