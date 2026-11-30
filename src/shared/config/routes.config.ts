export const RouteSegments = {
    ROOT: '',

    COURSES: 'courses',
    COURSE_CREATE: 'create',
    COURSE_EDIT: 'edit',

    ARTICLES: 'articles',
    ARTICLES_CREATE: 'create',
    ARTICLE_EDIT: ':id/edit',

    /** Юридические документы /legal/privacy|consent|publication|terms|cookies (LEGAL_DOC_IDS) */
    LEGAL: 'legal',

    /** Публичная страница сертификата /certificates/:code */
    CERTIFICATES: 'certificates',
    CERTIFICATE_CODE: ':code',

    ACCOUNT: 'account',
    OVERVIEW: 'overview',
    MY_COURSES: 'courses',
    LIBRARY: 'library',
    MODERATION: 'moderation',
    SETTINGS: 'settings',
    ANALYTICS: 'analytics',
    /** Админка рассылки /account/newsletter и публичные /newsletter/confirm|unsubscribe */
    NEWSLETTER: 'newsletter',
    NEWSLETTER_CONFIRM: 'confirm',
    NEWSLETTER_UNSUBSCRIBE: 'unsubscribe',
    /** Обращения: /account/support — свои, /account/support-inbox — очередь админа */
    SUPPORT: 'support',
    SUPPORT_INBOX: 'support-inbox',

    /** Должен совпадать с OAUTH_REDIRECT_PATH бекенда */
    AUTH_CALLBACK: 'auth/callback',

    WILDCARD: '**',
} as const;

/** @deprecated Только для совместимости с прежними ссылками и регрессионными фикстурами. */
export const DEFAULT_COURSE_SLUG = 'modern-angular';

/**
 * Query-параметры страницы курса: открыть урок и прокрутить к комментарию в нём
 * (переход из уведомления), открыть статью в справочнике («Понравилось» в профиле).
 * Страница применяет их и убирает из адреса.
 */
export const COURSE_PAGE_QUERY = {
    LESSON: 'lesson',
    COMMENT: 'comment',
    ARTICLE: 'article',
} as const;

const seg = encodeURIComponent;

export const RouteBuilder = {
    HOME: () => '/',

    ARTICLE_CREATE: () => `/${RouteSegments.ARTICLES}/${RouteSegments.ARTICLES_CREATE}`,
    ARTICLE_DETAILS: (id: string) => `/${RouteSegments.ARTICLES}/${seg(id)}`,
    ARTICLE_EDIT: (id: string) => `/${RouteSegments.ARTICLES}/${seg(id)}/edit`,

    COURSE_CATALOG: () => `/${RouteSegments.COURSES}`,
    COURSE_CREATE: () => `/${RouteSegments.COURSES}/${RouteSegments.COURSE_CREATE}`,
    COURSE_DETAILS: (slug: string) => `/${RouteSegments.COURSES}/${seg(slug)}`,
    COURSE_EDIT: (slug: string) =>
        `/${RouteSegments.COURSES}/${seg(slug)}/${RouteSegments.COURSE_EDIT}`,
    /** @deprecated Для новых переходов используйте COURSE_CATALOG или COURSE_DETAILS. */
    DEFAULT_COURSE: () => `/${RouteSegments.COURSES}/${DEFAULT_COURSE_SLUG}`,

    CERTIFICATE: (code: string) => `/${RouteSegments.CERTIFICATES}/${seg(code)}`,
    /** doc — LegalDocId (shared/config/legal.config); строкой, чтобы не тянуть тип сюда */
    LEGAL: (doc: string) => `/${RouteSegments.LEGAL}/${seg(doc)}`,

    ACCOUNT_COURSES: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.MY_COURSES}`,
    ACCOUNT_LIBRARY: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.LIBRARY}`,
    ACCOUNT_MODERATION: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.MODERATION}`,
    ACCOUNT_OVERVIEW: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.OVERVIEW}`,
    ACCOUNT_SETTINGS: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.SETTINGS}`,
    ACCOUNT_ANALYTICS: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.ANALYTICS}`,
    ACCOUNT_NEWSLETTER: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.NEWSLETTER}`,
    /** Ссылка из письма с ответом поддержки (support-emails.ts бекенда) */
    ACCOUNT_SUPPORT: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.SUPPORT}`,
    /** Ссылка из письма о новом обращении (support.use-cases.ts бекенда) */
    ACCOUNT_SUPPORT_INBOX: () => `/${RouteSegments.ACCOUNT}/${RouteSegments.SUPPORT_INBOX}`,
} as const;
