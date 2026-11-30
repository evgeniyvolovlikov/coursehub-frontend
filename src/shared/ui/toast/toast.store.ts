import { DestroyRef, Injectable, inject, signal } from '@angular/core';

import { ToastItem, ToastType } from './toast.types';

const TOAST_EXIT_MS = 300;
const DEFAULT_DURATION_MS = 5000;

@Injectable({ providedIn: 'root' })
export class ToastStore {
    private nextId = 0;
    private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
    private readonly exitTimers = new Set<ReturnType<typeof setTimeout>>();

    private readonly toastsState = signal<readonly ToastItem[]>([]);
    private readonly leavingIds = signal<ReadonlySet<number>>(new Set());

    readonly toasts = this.toastsState.asReadonly();

    constructor() {
        inject(DestroyRef).onDestroy(() => this.clear());
    }

    show(message: string, type: ToastType = 'info', duration = DEFAULT_DURATION_MS): void {
        const id = this.nextId++;
        this.toastsState.update((list) => [...list, { id, message, type }]);

        if (duration > 0) {
            this.timers.set(
                id,
                setTimeout(() => this.dismiss(id), duration),
            );
        }
    }

    isLeaving(id: number): boolean {
        return this.leavingIds().has(id);
    }

    success(message: string, duration?: number): void {
        this.show(message, 'success', duration);
    }

    error(message: string, duration?: number): void {
        this.show(message, 'error', duration);
    }

    warning(message: string, duration?: number): void {
        this.show(message, 'warning', duration);
    }

    info(message: string, duration?: number): void {
        this.show(message, 'info', duration);
    }

    dismiss(id: number): void {
        if (!this.toastsState().some((toast) => toast.id === id) || this.isLeaving(id)) return;

        const timer = this.timers.get(id);
        if (timer) {
            clearTimeout(timer);
            this.timers.delete(id);
        }

        // Сначала exit-анимация, потом удаление из DOM
        this.leavingIds.update((set) => new Set(set).add(id));

        const exitTimer = setTimeout(() => {
            this.exitTimers.delete(exitTimer);
            this.toastsState.update((list) => list.filter((toast) => toast.id !== id));
            this.leavingIds.update((set) => {
                const next = new Set(set);
                next.delete(id);
                return next;
            });
        }, TOAST_EXIT_MS);
        this.exitTimers.add(exitTimer);
    }

    clear(): void {
        for (const timer of this.timers.values()) clearTimeout(timer);
        for (const timer of this.exitTimers) clearTimeout(timer);
        this.timers.clear();
        this.exitTimers.clear();
        this.toastsState.set([]);
        this.leavingIds.set(new Set());
    }
}
