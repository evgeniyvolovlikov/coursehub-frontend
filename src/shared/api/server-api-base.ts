import { InjectionToken } from '@angular/core';

/**
 * Адрес API, по которому ходит SSR-сервер: http://backend:3000/api (внутренняя сеть
 * Docker, без nginx и TLS). Задаётся только в app.config.server.ts из API_INTERNAL_URL.
 * В браузере — null: запросы идут на относительный apiUrl, как раньше.
 * Нужен, потому что относительный адрес (/api/…) на сервере некуда отправить.
 */
export const SERVER_API_BASE = new InjectionToken<string | null>('SERVER_API_BASE', {
    providedIn: 'root',
    factory: () => null,
});
