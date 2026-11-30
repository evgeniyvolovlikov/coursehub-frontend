import { Injector, inject } from '@angular/core';
import { Route, Routes } from '@angular/router';

import type { ArticleEditorPageComponent } from '@pages/article-editor-page/article-editor-page.component';
import type { CourseEditorPageComponent } from '@pages/course-editor-page/course-editor-page.component';
import type { NewsletterPageComponent } from '@pages/newsletter-page/newsletter-page.component';

import { FEATURES } from '@shared/config/features.config';
import { LEGAL_DOC_IDS } from '@shared/config/legal.config';
import { RouteBuilder, RouteSegments } from '@shared/config/routes.config';

import { environment } from '../../environments/environment';
import { authGuard } from '../guards/auth.guard';
import { courseOwnerGuard } from '../guards/course-owner.guard';
import { adminGuard } from '../guards/create-role.guard';
import { guestGuard } from '../guards/guest.guard';
import { unsavedChangesGuard } from '../guards/unsaved-changes.guard';
import { AccountLayoutComponent } from '../layouts/account-layout/account-layout.component';
import { MainLayoutComponent } from '../layouts/main-layout/main-layout.component';

/**
 * Словарь лендинга догружается до показа страницы (сохранённый en/zh — без кадра на русском).
 * Виджет лендинга импортируется ДИНАМИЧЕСКИ: статический импорт resolver-а из
 * '@widgets/course-landing' тащил весь лендинг (~100 КБ, со словарём ru) в main-бандл
 * каждой страницы. Injector берём до await — после него контекст инъекции потерян.
 */
const landingI18nResolver = async (): Promise<void> => {
    const injector = inject(Injector);
    const { LandingI18n } = await import('@widgets/course-landing');
    await injector.get(LandingI18n).preload();
};

const defaultRedirect: Route = {
    path: RouteSegments.ROOT,
    pathMatch: 'full',
    redirectTo: RouteBuilder.COURSE_CATALOG(),
};

/** Общая защита редакторов: admin-only + подтверждение ухода с несохранёнными правками */
const ADMIN_EDITOR: Pick<Route, 'canActivate' | 'canDeactivate'> = {
    canActivate: [authGuard, adminGuard],
    canDeactivate: [unsavedChangesGuard],
};

const loadCourseEditor = (): Promise<typeof CourseEditorPageComponent> =>
    import('@pages/course-editor-page/course-editor-page.component').then(
        (c) => c.CourseEditorPageComponent,
    );

const loadArticleEditor = (): Promise<typeof ArticleEditorPageComponent> =>
    import('@pages/article-editor-page/article-editor-page.component').then(
        (c) => c.ArticleEditorPageComponent,
    );

/** Редакторы выключены (FEATURES.contentEditor): уроки и статьи — файлы в репозитории */
const editorRoutes = (...routes: Route[]): Routes => (FEATURES.contentEditor ? routes : []);

const COURSE_ROUTES: Routes = [
    ...(environment.demoMode
        ? [
              {
                  path: RouteSegments.ROOT,
                  pathMatch: 'full',
                  redirectTo: RouteBuilder.HOME(),
              } satisfies Route,
          ]
        : [
              {
                  path: RouteSegments.ROOT,
                  pathMatch: 'full',
                  loadComponent: () =>
                      import('@pages/course-catalog-page/course-catalog-page.component').then(
                          (c) => c.CourseCatalogPageComponent,
                      ),
                  title: 'marketplace.catalog',
              } satisfies Route,
          ]),
    ...editorRoutes({
        path: RouteSegments.COURSE_CREATE,
        canActivate: [authGuard],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: loadCourseEditor,
        title: 'routes.newCourse',
    }),
    {
        path: ':slug',
        children: [
            {
                path: RouteSegments.ROOT,
                loadComponent: () =>
                    import('@pages/course-page/course-page.component').then(
                        (c) => c.CoursePageComponent,
                    ),
                title: 'routes.course',
                // FlaggedPreloading: следующая страница после лендинга — грузим заранее
                data: { preload: true },
            },
            ...editorRoutes({
                path: RouteSegments.COURSE_EDIT,
                canActivate: [authGuard, courseOwnerGuard],
                canDeactivate: [unsavedChangesGuard],
                loadComponent: loadCourseEditor,
                title: 'routes.editCourse',
            }),
            { path: RouteSegments.WILDCARD, redirectTo: '' },
        ],
    },
];

const ARTICLE_ROUTES: Routes = [
    defaultRedirect,
    ...editorRoutes({
        path: RouteSegments.ARTICLES_CREATE,
        ...ADMIN_EDITOR,
        loadComponent: loadArticleEditor,
        title: 'routes.newArticle',
    }),
    ...editorRoutes({
        path: RouteSegments.ARTICLE_EDIT,
        ...ADMIN_EDITOR,
        loadComponent: loadArticleEditor,
        title: 'routes.editArticle',
    }),
    {
        path: ':id',
        loadComponent: () =>
            import('@pages/article-detail-page/article-detail-page.component').then(
                (c) => c.ArticleDetailPageComponent,
            ),
        title: 'marketplace.article',
    },
];

/** Юридические документы: без входа, в общем layout с шапкой; тексты — в legal-page */
const LEGAL_ROUTES: Routes = [
    { path: RouteSegments.ROOT, pathMatch: 'full', redirectTo: RouteBuilder.LEGAL('privacy') },
    ...LEGAL_DOC_IDS.map((doc): Route => ({
        path: doc,
        loadComponent: () =>
            import('@pages/legal-page/legal-page.component').then((c) => c.LegalPageComponent),
        data: { doc },
        title: `routes.legal.${doc}`,
    })),
];

/** Публичная проверка сертификата: без входа, в общем layout с шапкой */
const CERTIFICATE_ROUTES: Routes = [
    { path: RouteSegments.ROOT, pathMatch: 'full', redirectTo: RouteBuilder.HOME() },
    {
        path: RouteSegments.CERTIFICATE_CODE,
        loadComponent: () =>
            import('@pages/certificate-page/certificate-page.component').then(
                (c) => c.CertificatePageComponent,
            ),
        title: 'routes.certificate',
    },
];

const ACCOUNT_ROUTES: Routes = [
    { path: RouteSegments.ROOT, redirectTo: RouteSegments.OVERVIEW, pathMatch: 'full' },
    {
        path: RouteSegments.OVERVIEW,
        loadComponent: () =>
            import('@pages/account-overview-page/account-overview-page.component').then(
                (c) => c.AccountOverviewPageComponent,
            ),
        title: 'routes.profile',
    },
    {
        path: RouteSegments.MY_COURSES,
        loadComponent: () =>
            import('@pages/course-catalog-page/course-catalog-page.component').then(
                (c) => c.CourseCatalogPageComponent,
            ),
        data: { owned: true },
        title: 'marketplace.owned',
    },
    ...(environment.demoMode
        ? [
              {
                  path: RouteSegments.LIBRARY,
                  redirectTo: RouteSegments.OVERVIEW,
                  pathMatch: 'full',
              } satisfies Route,
          ]
        : [
              {
                  path: RouteSegments.LIBRARY,
                  loadComponent: () =>
                      import('@pages/course-catalog-page/course-catalog-page.component').then(
                          (c) => c.CourseCatalogPageComponent,
                      ),
                  data: { library: true },
                  title: 'marketplace.library',
              } satisfies Route,
          ]),
    {
        path: RouteSegments.MODERATION,
        canActivate: [adminGuard],
        loadComponent: () =>
            import('@pages/course-catalog-page/course-catalog-page.component').then(
                (c) => c.CourseCatalogPageComponent,
            ),
        data: { moderation: true },
        title: 'marketplace.moderation',
    },
    {
        path: RouteSegments.SETTINGS,
        loadComponent: () =>
            import('@pages/account-settings/account-settings-page.component').then(
                (c) => c.AccountSettingsPageComponent,
            ),
        title: 'routes.accountSettings',
    },
    // Поддержка выключена на старте (FEATURES.support): вопросы — на почту из «Контактов»
    ...(FEATURES.support
        ? [
              {
                  path: RouteSegments.SUPPORT,
                  loadComponent: () =>
                      import('@pages/account-support-page/account-support-page.component').then(
                          (c) => c.AccountSupportPageComponent,
                      ),
                  title: 'routes.support',
              } satisfies Route,
          ]
        : []),
    {
        path: RouteSegments.ANALYTICS,
        canActivate: [adminGuard],
        loadComponent: () =>
            import('@pages/analytics-page/analytics-page.component').then(
                (c) => c.AnalyticsPageComponent,
            ),
        title: 'routes.analytics',
    },
    // Рассылка выключена на старте (FEATURES.newsletter): /account/newsletter уводит на главную
    ...(FEATURES.newsletter
        ? [
              {
                  path: RouteSegments.NEWSLETTER,
                  canActivate: [adminGuard],
                  loadComponent: () =>
                      import('@pages/newsletter-admin-page/newsletter-admin-page.component').then(
                          (c) => c.NewsletterAdminPageComponent,
                      ),
                  title: 'routes.newsletter',
              } satisfies Route,
          ]
        : []),
    ...(FEATURES.support
        ? [
              {
                  path: RouteSegments.SUPPORT_INBOX,
                  canActivate: [adminGuard],
                  loadComponent: () =>
                      import('@pages/support-admin-page/support-admin-page.component').then(
                          (c) => c.SupportAdminPageComponent,
                      ),
                  title: 'routes.supportInbox',
              } satisfies Route,
          ]
        : []),
];

/** Ссылки из писем рассылки: без входа, в общем layout с шапкой. mode — из data */
const loadNewsletterPage = (): Promise<typeof NewsletterPageComponent> =>
    import('@pages/newsletter-page/newsletter-page.component').then(
        (c) => c.NewsletterPageComponent,
    );

const NEWSLETTER_ROUTES: Routes = [
    { path: RouteSegments.ROOT, pathMatch: 'full', redirectTo: RouteBuilder.HOME() },
    {
        path: RouteSegments.NEWSLETTER_CONFIRM,
        loadComponent: loadNewsletterPage,
        data: { mode: 'confirm' },
        title: 'routes.newsletterConfirm',
    },
    {
        path: RouteSegments.NEWSLETTER_UNSUBSCRIBE,
        loadComponent: loadNewsletterPage,
        data: { mode: 'unsubscribe' },
        title: 'routes.newsletterUnsubscribe',
    },
];

export const APP_ROUTES: Routes = [
    {
        path: RouteSegments.ROOT,
        pathMatch: 'full',
        canActivate: environment.demoMode ? [] : [guestGuard],
        loadComponent: () =>
            import('@pages/landing-page/landing-page.component').then(
                (m) => m.LandingPageComponent,
            ),
        resolve: { i18n: landingI18nResolver },
    },

    { path: RouteSegments.COURSES, component: MainLayoutComponent, children: COURSE_ROUTES },
    { path: RouteSegments.ARTICLES, component: MainLayoutComponent, children: ARTICLE_ROUTES },
    ...(environment.demoMode
        ? []
        : [{ path: RouteSegments.LEGAL, component: MainLayoutComponent, children: LEGAL_ROUTES }]),
    // Сертификаты выключены на старте (FEATURES.certificates): /certificates/* — на главную
    ...(FEATURES.certificates
        ? [
              {
                  path: RouteSegments.CERTIFICATES,
                  component: MainLayoutComponent,
                  children: CERTIFICATE_ROUTES,
              } satisfies Route,
          ]
        : []),
    // Ссылки из писем рассылки: пока рассылка выключена, /newsletter/* — неизвестный адрес
    ...(FEATURES.newsletter
        ? [
              {
                  path: RouteSegments.NEWSLETTER,
                  component: MainLayoutComponent,
                  children: NEWSLETTER_ROUTES,
              } satisfies Route,
          ]
        : []),
    {
        path: RouteSegments.ACCOUNT,
        component: AccountLayoutComponent,
        canActivate: [authGuard],
        children: ACCOUNT_ROUTES,
    },
    ...(environment.demoMode
        ? []
        : [
              {
                  path: RouteSegments.AUTH_CALLBACK,
                  loadComponent: () =>
                      import('@pages/auth-callback-page/auth-callback-page.component').then(
                          (c) => c.AuthCallbackPageComponent,
                      ),
              } satisfies Route,
          ]),
    {
        // Неизвестный URL: вошедший — на дефолтный курс (guestGuard), гость — на главную
        path: RouteSegments.WILDCARD,
        canActivate: [guestGuard],
        children: [{ path: RouteSegments.WILDCARD, redirectTo: RouteBuilder.HOME() }],
    },
];
