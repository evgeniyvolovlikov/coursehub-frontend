import { Injectable } from '@angular/core';

/**
 * Стек открытых оверлеев (модалки, дровера). Нужен, чтобы глобальные обработчики
 * (Escape и т.п.) реагировали только на верхний оверлей, а не на все сразу.
 */
@Injectable({ providedIn: 'root' })
export class OverlayStackService {
    private readonly stack: object[] = [];

    push(overlay: object): void {
        if (!this.stack.includes(overlay)) {
            this.stack.push(overlay);
        }
    }

    remove(overlay: object): void {
        const index = this.stack.lastIndexOf(overlay);
        if (index !== -1) {
            this.stack.splice(index, 1);
        }
    }

    isTop(overlay: object): boolean {
        return this.stack[this.stack.length - 1] === overlay;
    }
}
