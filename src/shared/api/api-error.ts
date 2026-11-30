import { HttpErrorResponse } from '@angular/common/http';

import type { z } from 'zod';

import type { TranslateFn } from '../i18n';

/**
 * Тело ошибки — 1:1 с DomainExceptionFilter бекенда (app/filters/domain-exception.filter.ts).
 * `error` — имя доменного исключения (CourseAccessDeniedException, InvalidRefreshTokenException…)
 * или HttpException (BadRequestException для ValidationPipe, ThrottlerException для 429).
 */
export interface ApiErrorResponse {
    statusCode: number;
    error: string;
    message: string | string[];
    timestamp: string;
    /** URL запроса — бекенд добавляет всегда */
    path?: string;
    /** pino request id: показывать в «сообщите в поддержку», искать в логах/Sentry */
    requestId?: string;
}

/** Синтетические коды: ошибки, которые произошли не на сервере */
export const CLIENT_ERROR_CODE = {
    NETWORK: 0,
    CONTRACT_VIOLATION: -1,
} as const;

export interface ApiError extends ApiErrorResponse {
    /** Массив сообщений — это ошибки ValidationPipe */
    readonly isValidation: boolean;
    /** Единое сообщение для тоста/баннера */
    readonly displayMessage: string;
}

/** Тексты ошибок, которые формирует сам клиент, — ключи основного словаря */
const MESSAGE_KEY = {
    NETWORK: 'errors.api.network',
    TOO_MANY_REQUESTS: 'errors.api.tooManyRequests',
    CONTRACT: 'errors.api.contract',
    UNAVAILABLE: 'errors.api.unavailable',
} as const;

export function isApiError(value: unknown): value is ApiError {
    const candidate = value as Partial<ApiError> | null;
    return (
        typeof candidate === 'object' &&
        candidate !== null &&
        typeof candidate.statusCode === 'number' &&
        typeof candidate.displayMessage === 'string' &&
        typeof candidate.isValidation === 'boolean'
    );
}

function isNestErrorBody(body: unknown): body is ApiErrorResponse {
    return typeof body === 'object' && body !== null && 'statusCode' in body && 'message' in body;
}

/**
 * Приводит любую ошибку HTTP к ApiError. Идемпотентна: интерцептор уже нормализует,
 * повторный вызов в сторе вернёт тот же объект, а не «NetworkError».
 * translate — для текстов, которые формирует клиент (сеть, 429, 5xx без тела).
 */
export function normalizeApiError(raw: unknown, translate: TranslateFn): ApiError {
    if (isApiError(raw)) {
        return raw;
    }

    const body = raw instanceof HttpErrorResponse ? raw.error : (raw as { error?: unknown })?.error;

    if (isNestErrorBody(body)) {
        const messages = Array.isArray(body.message) ? body.message : [body.message];
        return {
            ...body,
            isValidation: Array.isArray(body.message),
            // Текст ThrottlerException английский и технический — подменяем
            displayMessage:
                body.statusCode === 429
                    ? translate(MESSAGE_KEY.TOO_MANY_REQUESTS)
                    : messages.join('; '),
        };
    }

    // HTTP-ответ без Nest-тела (502 от прокси и т.п.) — это не сетевая ошибка.
    // 429 приходит С Nest-телом (ThrottlerException) и обрабатывается веткой выше
    if (raw instanceof HttpErrorResponse && raw.status > 0) {
        return {
            statusCode: raw.status,
            error: raw.statusText || 'HttpError',
            message: raw.message,
            timestamp: new Date().toISOString(),
            isValidation: false,
            displayMessage: translate(MESSAGE_KEY.UNAVAILABLE),
        };
    }

    const networkMessage = translate(MESSAGE_KEY.NETWORK);
    return {
        statusCode: CLIENT_ERROR_CODE.NETWORK,
        error: 'NetworkError',
        message: networkMessage,
        timestamp: new Date().toISOString(),
        isValidation: false,
        displayMessage: networkMessage,
    };
}

/**
 * Нарушение контракта (Anti-corruption layer): ответ не прошёл Zod-схему.
 * Это баг интеграции, а не пользователя — поэтому нейтральный текст в UI и
 * подробности (path + issues) только в консоль/телеметрию.
 */
export function contractViolation(
    endpoint: string,
    error: z.ZodError,
    translate: TranslateFn,
): ApiError {
    console.error(`[API contract] ${endpoint}`, error.issues);
    return {
        statusCode: CLIENT_ERROR_CODE.CONTRACT_VIOLATION,
        error: 'ContractViolation',
        message: error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
        timestamp: new Date().toISOString(),
        isValidation: false,
        displayMessage: translate(MESSAGE_KEY.CONTRACT),
    };
}

/** Текст для пользователя: сообщение сервера, иначе запасной вариант */
export function getErrorMessage(err: unknown, fallback: string): string {
    return isApiError(err) ? err.displayMessage : fallback;
}

/** HTTP-статус любой ошибки без построения текста; сетевая ошибка — CLIENT_ERROR_CODE.NETWORK */
export function apiStatusOf(err: unknown): number {
    if (isApiError(err)) return err.statusCode;
    if (err instanceof HttpErrorResponse && err.status > 0) return err.status;
    const body = (err as { error?: unknown } | null)?.error;
    return isNestErrorBody(body) ? body.statusCode : CLIENT_ERROR_CODE.NETWORK;
}

export const isUnauthorized = (err: unknown): boolean => apiStatusOf(err) === 401;
export const isForbidden = (err: unknown): boolean => apiStatusOf(err) === 403;
