import { DestroyRef, Signal, WritableSignal, computed, inject, signal } from '@angular/core';

import { Observable, Subscription, defer, throwError } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';

import { getErrorMessage } from './api-error';

export interface LatestRequestHandlers<T> {
    next: (value: T) => void;
    error?: (err: unknown) => void;
}

export interface LatestRequest {
    /** Идёт ли сейчас актуальный запрос */
    readonly loading: Signal<boolean>;
    /**
     * Запускает запрос. Предыдущий запрос отменяется (отписка прерывает и HTTP-вызов),
     * а его ответ никогда не дойдёт до обработчиков: устаревший ответ не перезапишет свежий.
     */
    run<T>(source$: Observable<T>, handlers: LatestRequestHandlers<T>): void;
    /** Отменяет текущий запрос и гасит индикатор загрузки */
    cancel(): void;
}

/**
 * Состояние одного «канала» чтения (список, деталь, скелет). Заменяет ручные счётчики запросов
 * и `finalize(() => loading.set(false))`, которые устаревший запрос мог выполнить раньше времени.
 * Вызывать только в контексте внедрения (инициализатор поля стора): при уничтожении стора
 * запрос отменяется сам.
 */
export function createLatestRequest(): LatestRequest {
    const loading = signal(false);
    let current: Subscription | null = null;
    let runId = 0;

    const cancel = (): void => {
        runId += 1; // finalize отменяемого запроса не должен трогать индикатор
        current?.unsubscribe();
        current = null;
        loading.set(false);
    };

    const run = <T>(source$: Observable<T>, { next, error }: LatestRequestHandlers<T>): void => {
        const id = ++runId;
        current?.unsubscribe();
        loading.set(true);

        current = source$
            .pipe(
                finalize(() => {
                    if (id === runId) {
                        loading.set(false);
                    }
                }),
            )
            .subscribe({ next, ...(error ? { error } : {}) });
    };

    inject(DestroyRef).onDestroy(cancel);

    return { loading: loading.asReadonly(), run, cancel };
}

// ─────────────────────────────── Запись: мутации ───────────────────────────────

export interface MutationState {
    /** Выполняется хотя бы одна мутация */
    readonly pending: Signal<boolean>;
    /** Сообщение об ошибке последней мутации (текст сервера или запасной вариант) */
    readonly error: Signal<string | null>;
    /**
     * Оборачивает запрос записи: на подписке включает `pending` и сбрасывает ошибку, при сбое
     * записывает сообщение и пробрасывает ошибку дальше (вызывающий сам решает, что показать),
     * по завершении или отписке снимает `pending`. Побочные эффекты успеха (`tap`) добавляйте
     * к запросу до вызова `track`.
     */
    track<T>(source$: Observable<T>, fallbackMessage: string): Observable<T>;
    clearError(): void;
}

/**
 * Состояние мутаций стора. Если у стора уже есть сигнал ошибки, который должен показывать и
 * ошибки загрузки (так сделано в ArticleStore, LessonAdminStore, CourseDataStore), передайте его:
 * помощник будет писать в тот же сигнал.
 */
export function createMutationState(
    errorSignal: WritableSignal<string | null> = signal<string | null>(null),
): MutationState {
    const inFlight = signal(0);

    return {
        pending: computed(() => inFlight() > 0),
        error: errorSignal.asReadonly(),
        clearError: () => errorSignal.set(null),
        track: <T>(source$: Observable<T>, fallbackMessage: string): Observable<T> =>
            defer(() => {
                // Счётчик, а не флаг: две одновременные мутации не гасят `pending` друг друга
                inFlight.update((count) => count + 1);
                errorSignal.set(null);

                return source$.pipe(
                    catchError((err: unknown) => {
                        errorSignal.set(getErrorMessage(err, fallbackMessage));
                        return throwError(() => err);
                    }),
                    finalize(() => inFlight.update((count) => count - 1)),
                );
            }),
    };
}
