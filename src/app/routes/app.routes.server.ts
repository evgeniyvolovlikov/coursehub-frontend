import { RenderMode, type ServerRoute } from '@angular/ssr';

import { LEGAL_DOC_IDS } from '@shared/config/legal.config';

import { environment } from '../../environments/environment';

/**
 * Что рендерить на сервере. Порядок важен: частные пути — раньше общих.
 */
export const SERVER_ROUTES: ServerRoute[] = [
    // Лендинг одинаков для всех — HTML собирается один раз при сборке
    { path: '', renderMode: RenderMode.Prerender },
    { path: 'courses', renderMode: RenderMode.Server },
    { path: 'courses/create', renderMode: RenderMode.Client },
    { path: 'courses/:slug/edit', renderMode: RenderMode.Client },
    { path: 'account/courses', renderMode: RenderMode.Client },
    { path: 'account/library', renderMode: RenderMode.Client },
    { path: 'account/moderation', renderMode: RenderMode.Client },
    { path: 'courses/:slug', renderMode: RenderMode.Server },
    // Документы — статичные страницы: пререндер при сборке, доступны поисковикам и без JS.
    // Явный список, а не 'legal/**': маршрут с ** пререндерить нельзя
    ...(environment.demoMode
        ? []
        : [
              ...LEGAL_DOC_IDS.map((doc): ServerRoute => ({
                  path: `legal/${doc}`,
                  renderMode: RenderMode.Prerender,
              })),
              { path: 'legal', renderMode: RenderMode.Server } satisfies ServerRoute,
          ]),
    // Возврат с OAuth — только в браузере: сессия (cookie) проверяется запросом из браузера.
    // На сервере проверка шла без cookie, «гость» уводился на лендинг, и только потом
    // браузер переходил на курс
    { path: 'auth/callback', renderMode: RenderMode.Client },
    // Редиректы (неизвестный адрес → главная) — ответом 302
    { path: '**', renderMode: RenderMode.Server },
];
