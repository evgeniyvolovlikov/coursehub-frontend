export interface FeatureFlags {
    /** Подписка на лендинге, /newsletter/confirm|unsubscribe, админка выпусков. NEWSLETTER_ENABLED */
    readonly newsletter: boolean;
    /** Получение сертификата, /certificates/:code, список в профиле. CERTIFICATES_ENABLED */
    readonly certificates: boolean;
    /** Отзывы о курсе: кнопка и панель на странице курса, рейтинг и секция на лендинге. REVIEWS_ENABLED */
    readonly reviews: boolean;
    /** Комментарии под уроками и уведомления об ответах (колокольчик). COMMENTS_ENABLED */
    readonly comments: boolean;
    /** Обращения в поддержку: /account/support, админка /account/support-inbox. SUPPORT_ENABLED */
    readonly support: boolean;
    /**
     * Редакторы курса и статей для админа (/courses/create, …/edit, /articles/create|edit).
     * Источник уроков и статей — база: тексты правятся здесь, без пересборки сайта.
     */
    readonly contentEditor: boolean;
}
