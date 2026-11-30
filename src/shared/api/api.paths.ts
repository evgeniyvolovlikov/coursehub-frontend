/**
 * Пути REST-эндпоинтов. Намеренно отделены от сегментов роутера.
 * Полные пути собираются функциями — строковая склейка в сервисах
 * (`${a}/${b}/${id}`) была главным источником опечаток.
 */
const seg = encodeURIComponent;

export const ApiPaths = {
    HEALTH: '/health',

    AUTH: {
        PROVIDER: (provider: string) => `/auth/${seg(provider)}`,
        /** Включённые на сервере способы входа */
        PROVIDERS: '/auth/providers',
        REFRESH: '/auth/refresh',
        LOGOUT: '/auth/logout',
        ACCOUNT: '/auth/account',
    },

    // Локальный demo-транспорт; такого маршрута нет на production backend.
    DEMO: { LOGIN: '/demo/session', MANAGED_COURSES: '/demo/courses' },

    PROFILE: {
        ME: '/profile/me',
    },

    ARTICLES: {
        ROOT: '/articles',
        BY_ID: (id: string) => `/articles/${seg(id)}`,
        NAVIGATION_TREE: '/articles/navigation-tree',
        /** PUT — полная замена уроков статьи */
        LESSONS: (id: string) => `/articles/${seg(id)}/lessons`,
        /** Просмотры и лайки статьи; PUT/DELETE …/like — поставить и снять лайк */
        ENGAGEMENT: (id: string) => `/articles/${seg(id)}/engagement`,
        LIKE: (id: string) => `/articles/${seg(id)}/like`,
        VIEW: (id: string) => `/articles/${seg(id)}/view`,
    },

    /** Комментарии под уроками: PATCH/DELETE по id, ответы, лайк, восстановление (админ) */
    COMMENTS: {
        BY_ID: (id: string) => `/comments/${seg(id)}`,
        REPLIES: (id: string) => `/comments/${seg(id)}/replies`,
        LIKE: (id: string) => `/comments/${seg(id)}/like`,
        RESTORE: (id: string) => `/comments/${seg(id)}/restore`,
        /** Ветка до комментария включительно — переход из уведомления */
        THREAD: (id: string) => `/comments/${seg(id)}/thread`,
    },

    /** PNG-превью ссылок 1200×630 для og:image (публичные) */
    OG: {
        COURSE: (slug: string) => `/og/courses/${seg(slug)}`,
        LESSON: (lessonId: string) => `/og/lessons/${seg(lessonId)}`,
        CERTIFICATE: (code: string) => `/og/certificates/${seg(code)}`,
    },

    /** Своя аналитика: приём событий — всем, дашборд — админу */
    ANALYTICS: {
        EVENTS: '/analytics/events',
        SUMMARY: '/analytics/summary',
    },

    /** Рассылка: подписка, подтверждение и отписка — публично; выпуски — админу */
    NEWSLETTER: {
        SUBSCRIBE: '/newsletter/subscribe',
        CONFIRM: '/newsletter/confirm',
        UNSUBSCRIBE: '/newsletter/unsubscribe',
        SUMMARY: '/newsletter/summary',
        CAMPAIGNS: '/newsletter/campaigns',
        CAMPAIGN_TEST: '/newsletter/campaigns/test',
        CAMPAIGN_RESUME: (id: string) => `/newsletter/campaigns/${seg(id)}/resume`,
    },

    /** Сертификаты: свои — вошедшим, проверка по коду — публично */
    /** «Понравилось» в профиле: лайкнутые уроки и статьи */
    LIKES: {
        MINE: '/likes/me',
    },

    CERTIFICATES: {
        MINE: '/certificates/me',
        BY_CODE: (code: string) => `/certificates/${seg(code)}`,
    },

    /** Обращения в поддержку: свои — вошедшим, очередь, ответ и закрытие — админу */
    SUPPORT: {
        TICKETS: '/support/tickets',
        MINE: '/support/tickets/me',
        REPLY: (id: string) => `/support/tickets/${seg(id)}/reply`,
        CLOSE: (id: string) => `/support/tickets/${seg(id)}/close`,
    },

    /** Модерация отзывов (админ) */
    REVIEWS: {
        HIDE: (id: string) => `/reviews/${seg(id)}/hide`,
        RESTORE: (id: string) => `/reviews/${seg(id)}/restore`,
    },

    /** Уведомления «вам ответили»: только свои, только вошедшим */
    NOTIFICATIONS: {
        ROOT: '/notifications',
        UNREAD_COUNT: '/notifications/unread-count',
        READ: (id: string) => `/notifications/${seg(id)}/read`,
        READ_ALL: '/notifications/read-all',
    },

    NAVIGATION: {
        SECTIONS: '/navigation/sections',
        SECTION: (id: string) => `/navigation/sections/${seg(id)}`,
        CATEGORIES: '/navigation/categories',
        CATEGORY: (id: string) => `/navigation/categories/${seg(id)}`,
    },

    /**
     * ⚠ Аудит: `/courses/sections/:id` и `/courses/lessons/:id` делят пространство
     * с `/courses/:slug`. GET-коллизии нет (разные методы/глубина), но слаги
     * `sections` и `lessons` должны быть запрещены валидатором курса на бекенде.
     */
    COURSES: {
        ROOT: '/courses',
        OWNED: '/courses/me/owned',
        LIBRARY: '/courses/me/library',
        DEMO_PURCHASE: (id: string) => `/courses/${seg(id)}/demo-purchase`,
        MODERATION_PENDING: '/courses/moderation/pending',
        MODERATION: (id: string) => `/courses/${seg(id)}/moderation`,
        BY_SLUG: (slug: string) => `/courses/${seg(slug)}`,
        BY_ID: (id: string) => `/courses/${seg(id)}`,
        PROGRESS: (slug: string) => `/courses/${seg(slug)}/progress`,
        SECTIONS: (courseId: string) => `/courses/${seg(courseId)}/sections`,
        SECTION: (id: string) => `/courses/sections/${seg(id)}`,
        LESSONS: (courseId: string) => `/courses/${seg(courseId)}/lessons`,
        LESSON: (id: string) => `/courses/lessons/${seg(id)}`,
        LESSON_DETAIL: (slug: string, lessonId: string) =>
            `/courses/${seg(slug)}/lessons/${seg(lessonId)}`,
        LESSON_PROGRESS: (lessonId: string) => `/courses/lessons/${seg(lessonId)}/progress`,
        LESSON_ENGAGEMENT: (lessonId: string) => `/courses/lessons/${seg(lessonId)}/engagement`,
        LESSON_LIKE: (lessonId: string) => `/courses/lessons/${seg(lessonId)}/like`,
        LESSON_VIEW: (lessonId: string) => `/courses/lessons/${seg(lessonId)}/view`,
        /** GET — откуда продолжить, PUT — сохранить позицию видео */
        LESSON_POSITION: (lessonId: string) => `/courses/lessons/${seg(lessonId)}/position`,
        /** Последний открытый урок курса — «Продолжить» */
        RESUME: (slug: string) => `/courses/${seg(slug)}/resume`,
        /** GET — лента, POST — новый комментарий */
        LESSON_COMMENTS: (lessonId: string) => `/courses/lessons/${seg(lessonId)}/comments`,
        /** Статьи боковой панели урока: урока или, если их нет, его модуля */
        LESSON_ARTICLES: (slug: string, lessonId: string) =>
            `/courses/${seg(slug)}/lessons/${seg(lessonId)}/articles`,
        /** Все статьи курса с кодом, уроками и модулями — фильтр справочника */
        ARTICLES: (slug: string) => `/courses/${seg(slug)}/articles`,
        /** Обзорная таблица силлабуса: статьи по модулям */
        ARTICLE_COVERAGE: (slug: string) => `/courses/${seg(slug)}/article-coverage`,
        /** Отзывы: сводка (средняя, звёзды, «могу ли я»), лента, свой отзыв (PUT/DELETE) */
        REVIEWS_SUMMARY: (slug: string) => `/courses/${seg(slug)}/reviews/summary`,
        REVIEWS: (slug: string) => `/courses/${seg(slug)}/reviews`,
        MY_REVIEW: (slug: string) => `/courses/${seg(slug)}/reviews/me`,
        /** GET — прогресс и выданный сертификат */
        MY_CERTIFICATE: (slug: string) => `/courses/${seg(slug)}/certificate/me`,
        /** POST — получить сертификат (идемпотентно) */
        CERTIFICATE: (slug: string) => `/courses/${seg(slug)}/certificate`,
        /** PUT — полная замена диапазонов модулей курса */
        MODULE_RANGES: (courseId: string) => `/courses/${seg(courseId)}/module-ranges`,
    },
} as const;
