import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject } from '@angular/core';

import { OverlayStackService } from '../../services/overlay-stack.service';
import { ScrollLockService } from '../../services/scroll-lock.service';

export interface OverlayController {
    /**
     * Синхронизировать оверлей с флагом «открыт». Открытие ставит запись в стеке и блокировку
     * скролла и запоминает элемент в фокусе; закрытие снимает всё и возвращает фокус.
     * Повторные вызовы с тем же значением ничего не делают.
     */
    sync(open: boolean): void;
    /** Верхний ли это оверлей в стеке (для обработки Escape и других глобальных клавиш) */
    isTop(): boolean;
}

/**
 * Общая часть поведения модальных оверлеев (modal, drawer): стек, блокировка скролла,
 * возврат фокуса и гарантированная очистка при уничтожении компонента.
 * Вызывать только в контексте внедрения (инициализатор поля или конструктор компонента).
 */
export function injectOverlay(): OverlayController {
    const documentRef = inject(DOCUMENT);
    const scrollLock = inject(ScrollLockService);
    const stack = inject(OverlayStackService);

    /** Идентичность оверлея в стеке */
    const token = {};
    let isActive = false;
    let previousFocused: HTMLElement | null = null;

    const open = (): void => {
        if (isActive) {
            return;
        }
        isActive = true;
        previousFocused = documentRef.activeElement as HTMLElement | null;
        stack.push(token);
        scrollLock.lock();
    };

    const close = (): void => {
        if (!isActive) {
            return;
        }
        isActive = false;
        stack.remove(token);
        scrollLock.unlock();
        previousFocused?.focus?.();
        previousFocused = null;
    };

    // Оверлей часто монтируют через @if сразу открытым и уничтожают, не дожидаясь effect
    inject(DestroyRef).onDestroy(close);

    return {
        sync: (shouldBeOpen) => (shouldBeOpen ? open() : close()),
        isTop: () => stack.isTop(token),
    };
}
