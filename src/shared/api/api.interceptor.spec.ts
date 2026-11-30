import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { nestErrorBody } from '../../testing/fixtures/api-responses';
import { ApiError, CLIENT_ERROR_CODE } from './api-error';
import { apiInterceptor } from './api.interceptor';

/** apiUrl из src/test-providers.ts */
const API = '/api';
const REFRESH = `${API}/auth/refresh`;

const unauthorized = { status: 401, statusText: 'Unauthorized' } as const;

/**
 * Интерцептор — самое рискованное место: refresh-токены ротируются, refresh ограничен
 * 5 запросами в минуту (AUTH_THROTTLE), а гонка вкладок даёт 401 «concurrent».
 */
describe('apiInterceptor', () => {
    let http: HttpClient;
    let backend: HttpTestingController;

    /** Ждём ошибку запроса как значение — так удобнее проверять её форму */
    const captureError = (url: string): Promise<unknown> =>
        firstValueFrom(http.get(url)).then(
            () => {
                throw new Error('Ожидалась ошибка');
            },
            (error: unknown) => error,
        );

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([apiInterceptor])),
                provideHttpClientTesting(),
            ],
        });
        http = TestBed.inject(HttpClient);
        backend = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        // Ни одного «висящего» запроса: иначе модульный refreshInFlight$ протёк бы в соседний тест
        backend.verify();
    });

    it('добавляет withCredentials только к запросам в API', () => {
        void firstValueFrom(http.get(`${API}/profile/me`));
        void firstValueFrom(http.get('https://cdn.example.com/data.json'));

        const apiReq = backend.expectOne(`${API}/profile/me`);
        const externalReq = backend.expectOne('https://cdn.example.com/data.json');

        expect(apiReq.request.withCredentials).toBe(true);
        expect(externalReq.request.withCredentials).toBe(false);

        apiReq.flush({});
        externalReq.flush({});
    });

    it('401 → refresh → повтор исходного запроса', async () => {
        const result = firstValueFrom(
            http.get<{ ok: boolean }>(`${API}/courses/frontend/progress`),
        );

        backend.expectOne(`${API}/courses/frontend/progress`).flush(null, unauthorized);

        const refresh = backend.expectOne(REFRESH);
        expect(refresh.request.method).toBe('POST');
        expect(refresh.request.withCredentials).toBe(true);
        refresh.flush({ success: true });

        backend.expectOne(`${API}/courses/frontend/progress`).flush({ ok: true });

        await expect(result).resolves.toEqual({ ok: true });
    });

    it('C3: пачка параллельных 401 даёт ОДИН refresh, повторяются все запросы', async () => {
        const first = firstValueFrom(http.get(`${API}/a`));
        const second = firstValueFrom(http.get(`${API}/b`));

        backend.expectOne(`${API}/a`).flush(null, unauthorized);
        backend.expectOne(`${API}/b`).flush(null, unauthorized);

        // match, а не expectOne: явно проверяем количество
        const refreshes = backend.match(REFRESH);
        expect(refreshes).toHaveLength(1);
        refreshes[0]!.flush({ success: true });

        backend.expectOne(`${API}/a`).flush('A');
        backend.expectOne(`${API}/b`).flush('B');

        await expect(Promise.all([first, second])).resolves.toEqual(['A', 'B']);
    });

    it('B3: refresh упал («concurrent» — токен ротировала другая вкладка), повтор проходит', async () => {
        const result = firstValueFrom(http.get(`${API}/x`));

        backend.expectOne(`${API}/x`).flush(null, unauthorized);
        backend
            .expectOne(REFRESH)
            .flush(
                nestErrorBody(
                    401,
                    'Refresh token was just used, retry with the new one',
                    'InvalidRefreshTokenException',
                ),
                unauthorized,
            );

        // Новые cookie уже в браузере — повтор исходного запроса успешен
        backend.expectOne(`${API}/x`).flush('data');

        await expect(result).resolves.toBe('data');
    });

    it('мёртвая сессия: после неудачного refresh и повтора — нормализованная 401', async () => {
        const error = captureError(`${API}/x`);

        backend.expectOne(`${API}/x`).flush(null, unauthorized);
        backend.expectOne(REFRESH).flush(nestErrorBody(401, 'Refresh token missing'), unauthorized);
        backend.expectOne(`${API}/x`).flush(nestErrorBody(401, 'Unauthorized'), unauthorized);

        const apiError = (await error) as ApiError;
        expect(apiError.statusCode).toBe(401);
        expect(apiError.displayMessage).toBe('Unauthorized');
        // Повтор был ровно один — бесконечного цикла нет (verify в afterEach)
    });

    it('401 на самом /auth/refresh не запускает refresh рекурсивно', async () => {
        const error = captureError(REFRESH);
        backend.expectOne(REFRESH).flush(nestErrorBody(401, 'Refresh token missing'), unauthorized);

        expect(((await error) as ApiError).statusCode).toBe(401);
    });

    it('401 на /auth/logout не продлевает сессию', async () => {
        const result = firstValueFrom(http.post(`${API}/auth/logout`, {}));
        backend.expectOne(`${API}/auth/logout`).flush(null, unauthorized);

        await expect(result).rejects.toMatchObject({ statusCode: 401 });
        expect(backend.match(REFRESH)).toHaveLength(0);
    });

    describe('нормализация ошибок', () => {
        it('ValidationPipe: массив сообщений → isValidation и склеенный текст', async () => {
            const error = captureError(`${API}/x`);
            backend
                .expectOne(`${API}/x`)
                .flush(nestErrorBody(400, ['slug: допустимы a-z', 'title should not be empty']), {
                    status: 400,
                    statusText: 'Bad Request',
                });

            const apiError = (await error) as ApiError;
            expect(apiError.isValidation).toBe(true);
            expect(apiError.displayMessage).toBe('slug: допустимы a-z; title should not be empty');
            expect(apiError.requestId).toBe('req-1');
        });

        it('B11: 429 ThrottlerException → понятный русский текст', async () => {
            const error = captureError(`${API}/x`);
            backend
                .expectOne(`${API}/x`)
                .flush(
                    nestErrorBody(
                        429,
                        'ThrottlerException: Too Many Requests',
                        'ThrottlerException',
                    ),
                    {
                        status: 429,
                        statusText: 'Too Many Requests',
                    },
                );

            expect(((await error) as ApiError).displayMessage).toMatch(/Слишком много запросов/);
        });

        it('502 от прокси без Nest-тела — не «сетевая ошибка»', async () => {
            const error = captureError(`${API}/x`);
            backend.expectOne(`${API}/x`).flush('<html>Bad Gateway</html>', {
                status: 502,
                statusText: 'Bad Gateway',
            });

            const apiError = (await error) as ApiError;
            expect(apiError.statusCode).toBe(502);
            expect(apiError.statusCode).not.toBe(CLIENT_ERROR_CODE.NETWORK);
        });

        it('обрыв сети → statusCode 0 и текст про соединение', async () => {
            const error = captureError(`${API}/x`);
            backend.expectOne(`${API}/x`).error(new ProgressEvent('error'));

            const apiError = (await error) as ApiError;
            expect(apiError.statusCode).toBe(CLIENT_ERROR_CODE.NETWORK);
            expect(apiError.displayMessage).toMatch(/соединение/);
        });
    });
});
