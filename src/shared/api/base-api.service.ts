import { HttpClient, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';
import { Observable, type OperatorFunction, map } from 'rxjs';
import type { z } from 'zod';

import { ENVIRONMENT } from '../config/environment.config';
import { contractViolation } from './api-error';

type QueryValue = string | number | boolean | undefined | null;
export type QueryParams = Readonly<Record<string, QueryValue>>;

/**
 * База для API-сервисов слайсов.
 *
 * Почему каждый метод чтения/записи требует схему: это Anti-corruption layer.
 * Ответ сервера попадает в стор только после `safeParse`, и TS-тип результата
 * выводится из схемы — «as SomeType» на сетевом слое больше не нужен.
 *
 * Без `@Injectable({ providedIn: 'root' })`: абстрактный класс не провайдится,
 * а `inject()` в инициализаторах полей работает в контексте наследника.
 */
export abstract class BaseApiService {
    protected readonly http = inject(HttpClient);
    protected readonly environment = inject(ENVIRONMENT);
    private readonly transloco = inject(TranslocoService);

    /** Единственное место, где добавляется префикс apiUrl */
    protected url(path: string): string {
        return `${this.environment.apiUrl}${path.startsWith('/') ? path : `/${path}`}`;
    }

    protected get<S extends z.ZodType>(
        path: string,
        schema: S,
        params?: QueryParams,
    ): Observable<z.output<S>> {
        return this.http
            .get<unknown>(this.url(path), { params: this.toParams(params) })
            .pipe(this.parseWith(schema, `GET ${path}`));
    }

    protected post<S extends z.ZodType, TBody>(
        path: string,
        body: TBody,
        schema: S,
    ): Observable<z.output<S>> {
        return this.http
            .post<unknown>(this.url(path), body)
            .pipe(this.parseWith(schema, `POST ${path}`));
    }

    protected patch<S extends z.ZodType, TBody>(
        path: string,
        body: TBody,
        schema: S,
    ): Observable<z.output<S>> {
        return this.http
            .patch<unknown>(this.url(path), body)
            .pipe(this.parseWith(schema, `PATCH ${path}`));
    }

    /** PUT — полная замена ресурса (уроки статьи, диапазоны модулей) */
    protected put<S extends z.ZodType, TBody>(
        path: string,
        body: TBody,
        schema: S,
    ): Observable<z.output<S>> {
        return this.http
            .put<unknown>(this.url(path), body)
            .pipe(this.parseWith(schema, `PUT ${path}`));
    }

    /** Для эндпоинтов с 204 No Content (DELETE, logout): тело не ожидается и не парсится */
    protected postNoContent<TBody>(path: string, body: TBody): Observable<void> {
        return this.http.post<unknown>(this.url(path), body).pipe(map(() => undefined));
    }

    /** DELETE с телом ответа (снятие лайка возвращает свежие счётчики) */
    protected deleteWithResponse<S extends z.ZodType>(
        path: string,
        schema: S,
    ): Observable<z.output<S>> {
        return this.http
            .delete<unknown>(this.url(path))
            .pipe(this.parseWith(schema, `DELETE ${path}`));
    }

    protected delete(path: string): Observable<void> {
        return this.http.delete<unknown>(this.url(path)).pipe(map(() => undefined));
    }

    /** Безопасный сегмент пути: слаги приходят из URL пользователя */
    protected segment(value: string): string {
        return encodeURIComponent(value);
    }

    /** throw внутри map превращается в error-нотификацию RxJS — стор обработает её как любую ApiError */
    private parseWith<S extends z.ZodType>(
        schema: S,
        endpoint: string,
    ): OperatorFunction<unknown, z.output<S>> {
        return map((raw: unknown): z.output<S> => {
            const result = schema.safeParse(raw);
            if (!result.success) {
                throw contractViolation(endpoint, result.error, (key, params) =>
                    this.transloco.translate(key, params),
                );
            }
            return result.data;
        });
    }

    private toParams(params?: QueryParams): HttpParams | undefined {
        if (!params) return undefined;

        let httpParams = new HttpParams();
        let hasAny = false;

        for (const [key, value] of Object.entries(params)) {
            if (value === undefined || value === null || value === '') continue;
            httpParams = httpParams.set(key, value);
            hasAny = true;
        }

        return hasAny ? httpParams : undefined;
    }
}
