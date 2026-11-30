import { isPlatformServer } from '@angular/common';
import {
    HttpErrorResponse,
    HttpEvent,
    HttpHandlerFn,
    HttpInterceptorFn,
    HttpRequest,
    HttpResponse,
} from '@angular/common/http';
import { PLATFORM_ID, REQUEST, inject } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';
import {
    Observable,
    catchError,
    filter,
    finalize,
    map,
    of,
    share,
    switchMap,
    take,
    throwError,
} from 'rxjs';

import { ENVIRONMENT } from '../config/environment.config';
import { type ApiError, normalizeApiError } from './api-error';
import { ApiPaths } from './api.paths';
import { DemoApiService } from './demo/demo-api.service';
import { SERVER_API_BASE } from './server-api-base';

/**
 * Эндпоинты, на 401 которых refresh не делаем: сам refresh (иначе рекурсия)
 * и logout (выход с протухшей cookie — штатный сценарий, а не повод её продлевать).
 */
const NO_REFRESH_PATHS: readonly string[] = [
    ApiPaths.AUTH.REFRESH,
    ApiPaths.AUTH.LOGOUT,
    ApiPaths.DEMO.LOGIN,
];

/*
 * Сверено с auth.controller.ts / auth-session.service.ts:
 *  - access_token: HttpOnly, SameSite=Lax, path=/, TTL 15 мин (JWT_ACCESS_TTL_MS);
 *  - refresh_token: HttpOnly, SameSite=Strict, path=/api/auth, TTL 7 дней, ротация;
 *  - POST /auth/refresh ограничен 5 запросами/мин (AUTH_THROTTLE) → дедупликация обязательна,
 *    иначе пачка параллельных 401 сама себя «забанит» 429-ми.
 */

/**
 * Единственный in-flight refresh на приложение.
 * БЫЛО: `refreshing$ ??= http.post(...)` без share() — холодный Observable,
 * поэтому N параллельных 401 давали N POST /auth/refresh (и гонку ротации токенов).
 * СТАЛО: share() — все ждущие запросы подписаны на один HTTP-вызов.
 * SSR: на сервере refresh не делается вовсе (см. ниже), поэтому модульная переменная,
 * общая для всех запросов сервера, там не используется.
 */
let refreshInFlight$: Observable<void> | null = null;

function refreshSession(next: HttpHandlerFn, url: string): Observable<void> {
    refreshInFlight$ ??= next(new HttpRequest('POST', url, {}, { withCredentials: true })).pipe(
        filter((event): event is HttpResponse<unknown> => event instanceof HttpResponse),
        take(1),
        map(() => undefined),
        finalize(() => (refreshInFlight$ = null)),
        share(),
    );
    return refreshInFlight$;
}

/**
 * IP посетителя для SSR-запросов: первый адрес X-Forwarded-For входящего запроса.
 * Его ставит Caddy (входящий XFF от клиента Caddy не принимает — подделать нельзя).
 * Нет заголовка (локально, без Caddy) — ничего не пробрасываем.
 */
function clientIpOf(request: Request | null): string | null {
    const forwarded = request?.headers.get('x-forwarded-for');
    const first = forwarded?.split(',')[0]?.trim();
    // Только IPv4/IPv6-символы: в заголовок бэкенду не уйдёт произвольная строка
    return first && /^[0-9a-fA-F:.]{2,45}$/.test(first) ? first : null;
}

export const apiInterceptor: HttpInterceptorFn = (req, next): Observable<HttpEvent<unknown>> => {
    const { apiUrl, demoMode } = inject(ENVIRONMENT);
    const transloco = inject(TranslocoService);
    const normalize = (error: unknown): ApiError =>
        normalizeApiError(error, (key, params) => transloco.translate(key, params));

    if (!(demoMode ? req.url.startsWith(apiUrl + '/') : req.url.startsWith(apiUrl))) {
        // Demo has no remote HTTP transport; local icons/translations are bundled.
        if (demoMode) {
            return throwError(() =>
                normalize(new HttpErrorResponse({ status: 403, url: req.url })),
            );
        }
        // Сторонние запросы: без cookie и без нормализации — это не наш контракт
        return next(req);
    }

    const path = req.url.slice(apiUrl.length);
    const isServer = isPlatformServer(inject(PLATFORM_ID));
    if (demoMode && isServer) {
        return throwError(() => normalize(new HttpErrorResponse({ status: 503, url: req.url })));
    }

    // Demo использует только локальный обработчик, в том числе refresh и повтор запроса.
    const mock = demoMode ? inject(DemoApiService) : null;
    const transport: HttpHandlerFn = mock ? (request) => mock.handle(request, apiUrl) : next;

    // SSR: относительный /api/… отправить некуда — идём во внутренний адрес бэкенда.
    // Сервер рендерит гостя: cookie нет, refresh бессмысленен, ошибка — как есть.
    if (isServer) {
        const serverBase = inject(SERVER_API_BASE);
        const clientIp = clientIpOf(inject(REQUEST, { optional: true }));
        const serverReq = req.clone({
            url: serverBase ? `${serverBase}${path}` : req.url,
            // Лимиты запросов бэкенда считаются по IP. SSR ходит в API напрямую (не через
            // Caddy) — без этого заголовка все гостевые рендеры делили бы одно ведро
            // по IP контейнера фронта, и сайт получал бы 429 уже при десятках просмотров.
            setHeaders: clientIp ? { 'X-Forwarded-For': clientIp } : {},
        });
        return next(serverReq).pipe(
            catchError((error: unknown) => throwError(() => normalize(error))),
        );
    }

    const authReq = req.clone({ withCredentials: true });
    const canRefresh = !NO_REFRESH_PATHS.includes(path);

    return transport(authReq).pipe(
        catchError((error: unknown) => {
            if (error instanceof HttpErrorResponse && error.status === 401 && canRefresh) {
                return refreshSession(transport, `${apiUrl}${ApiPaths.AUTH.REFRESH}`).pipe(
                    /**
                     * Повтор делаем и при НЕУДАЧНОМ refresh. Бекенд (refresh-tokens.use-case)
                     * отвечает 401 «concurrent», если тот же refresh-токен только что
                     * ротировала другая вкладка (grace 10 с) — при этом новые cookie уже лежат
                     * в браузере, и повтор исходного запроса пройдёт. Причину 401 бекенд
                     * наружу не отдаёт (только message), поэтому один слепой повтор дешевле
                     * парсинга текста. Если сессия мёртвая — повтор вернёт тот же 401.
                     */
                    catchError(() => of(undefined)),
                    // Повтор идёт через next (минуя этот интерцептор) — второго refresh не будет
                    switchMap(() => transport(authReq)),
                    // БЫЛО: ошибка повтора и ошибка refresh уходили наружу «сырыми» HttpErrorResponse
                    catchError((retryError: unknown) => throwError(() => normalize(retryError))),
                );
            }
            return throwError(() => normalize(error));
        }),
    );
};
