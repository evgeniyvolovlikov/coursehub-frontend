import { InjectionToken } from '@angular/core';

/**
 * Публичный адрес сайта для SSR (https://ngalg.dev): canonical, og:url, og:image,
 * JSON-LD. Задаётся только в app.config.server.ts из переменной SITE_URL.
 *
 * Зачем не environment.siteUrl: он вшивается при сборке, и один образ нельзя было бы
 * выкатить на другой домен (или домен сменить) без пересборки. И не origin запроса:
 * Caddy ходит в SSR по http, origin получился бы http://…
 */
export const SERVER_SITE_URL = new InjectionToken<string | null>('SERVER_SITE_URL', {
    providedIn: 'root',
    factory: () => null,
});
