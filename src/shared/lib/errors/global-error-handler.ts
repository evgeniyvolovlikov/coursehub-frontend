import { isPlatformServer } from '@angular/common';
import { ErrorHandler, Injectable, PLATFORM_ID, inject } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';

import { isApiError } from '../../api/api-error';
import { ToastStore } from '../../ui/toast';

/** Анти-спам: одна и та же ошибка в цикле change detection не должна заваливать экран тостами */
const TOAST_THROTTLE_MS = 3000;

/**
 * Отмена запроса — не ошибка. HttpClient с withFetch() при отписке зовёт
 * AbortController.abort(), и fetch отклоняет промис DOMException «AbortError» —
 * он долетает сюда как «необработанный», хотя запрос отменили намеренно
 * (новый запрос того же канала в createLatestRequest, уход со страницы).
 */
const isAbortError = (error: unknown): boolean =>
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError';

/**
 * Централизованный обработчик НЕперехваченных ошибок (исключения в шаблонах, effect,
 * подписках без error-колбэка). Ошибки HTTP, обработанные сторами, сюда не попадают.
 *
 * Здесь же — точка подключения телеметрии (Sentry и т.п.): заменить console.error.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
    private readonly toast = inject(ToastStore);
    private readonly transloco = inject(TranslocoService);
    private readonly isServer = isPlatformServer(inject(PLATFORM_ID));
    private lastToastAt = 0;

    handleError(error: unknown): void {
        if (isAbortError(error)) return;

        console.error('[Unhandled]', error);

        /*
         * На сервере — только лог. Тост, показанный при SSR, попадал в HTML страницы:
         * пользователь видел «Что-то пошло не так», пока браузер не перерисует приложение,
         * хотя в браузере ошибки нет (например, недоступный в SSR DOM API).
         */
        if (this.isServer) return;

        // 401 — штатный сценарий гостя: тост «вы не авторизованы» на каждой странице не нужен
        if (isApiError(error) && error.statusCode === 401) return;

        // У ApiError (включая CONTRACT_VIOLATION) уже есть нейтральный пользовательский текст
        this.notify(
            isApiError(error)
                ? error.displayMessage
                : this.transloco.translate('errors.unexpected'),
        );
    }

    private notify(message: string): void {
        const now = Date.now();
        if (now - this.lastToastAt < TOAST_THROTTLE_MS) return;
        this.lastToastAt = now;
        this.toast.error(message);
    }
}
