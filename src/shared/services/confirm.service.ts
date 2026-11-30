import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
    title: string;
    message: string;
    /** Подпись кнопки подтверждения (по умолчанию «Подтвердить») */
    confirmLabel?: string;
    /** Подпись кнопки отказа (по умолчанию «Отмена») */
    cancelLabel?: string;
    /** `danger` красит кнопку подтверждения как опасное действие */
    tone?: 'default' | 'danger';
}

export interface PendingConfirm extends ConfirmOptions {
    resolve: (result: boolean) => void;
}

/**
 * Диалог подтверждения в стиле приложения. Сервис хранит текущий запрос, а показывает его
 * ConfirmDialogComponent, который монтируется один раз в корневом компоненте.
 * Результат — `Promise<boolean>`: его принимают и маршрутные гварды, и обычный код.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
    private readonly pendingState = signal<PendingConfirm | null>(null);

    /** Текущий запрос подтверждения; `null`, когда диалог не нужен */
    readonly request = this.pendingState.asReadonly();

    confirm(options: ConfirmOptions): Promise<boolean> {
        // Новый запрос вытесняет предыдущий: тот считается отклонённым
        this.pendingState()?.resolve(false);

        return new Promise<boolean>((resolve) => {
            this.pendingState.set({ ...options, resolve });
        });
    }

    /** Ответ пользователя; вызывает ConfirmDialogComponent */
    answer(result: boolean): void {
        const pending = this.pendingState();
        if (!pending) {
            return;
        }

        this.pendingState.set(null);
        pending.resolve(result);
    }
}
