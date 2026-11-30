import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

/**
 * Счётчик блокировок прокрутки body. Прокрутка возвращается, когда снята
 * последняя блокировка. Каждый lock() должен быть сбалансирован ровно одним unlock().
 */
@Injectable({ providedIn: 'root' })
export class ScrollLockService {
    private readonly document = inject(DOCUMENT);
    private readonly locks = signal(0);
    private savedOverflow = '';

    get activeCount(): number {
        return this.locks();
    }

    lock(): void {
        if (this.locks() === 0) {
            const { body } = this.document;
            this.savedOverflow = body.style.overflow;
            body.style.overflow = 'hidden';
            body.classList.add('lock-scroll');
        }
        this.locks.update((count) => count + 1);
    }

    unlock(): void {
        const count = this.locks();
        if (count === 0) {
            return;
        }

        this.locks.set(count - 1);
        if (count === 1) {
            const { body } = this.document;
            body.style.overflow = this.savedOverflow;
            body.classList.remove('lock-scroll');
        }
    }
}
