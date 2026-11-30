import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

import { injectDemoMode } from '../../config/environment.config';

const STORAGE_KEY = 'ngalg.completed-lessons';
const DEMO_STORAGE_KEY = 'coursehub.demo.guest-progress.v1';

/**
 * Отметки «просмотрено» в браузере (localStorage): входа нет, прогресс живёт на этом
 * устройстве. На сервере (пререндер) хранилища нет — все уроки не отмечены.
 */
@Injectable({ providedIn: 'root' })
export class LessonProgressStorage {
    private readonly storageKey = injectDemoMode() ? DEMO_STORAGE_KEY : STORAGE_KEY;
    private readonly storage = ((): Storage | null => {
        try {
            return inject(DOCUMENT).defaultView?.localStorage ?? null;
        } catch {
            // Приватный режим части браузеров запрещает localStorage: отметки не сохранятся
            return null;
        }
    })();

    private readonly completed = new Set<string>(this.read());

    isCompleted(lessonId: string): boolean {
        return this.completed.has(lessonId);
    }

    countCompleted(lessonIds: readonly string[]): number {
        return lessonIds.filter((id) => this.completed.has(id)).length;
    }

    /** Переключает отметку и возвращает новое состояние */
    toggle(lessonId: string): boolean {
        const completed = !this.completed.has(lessonId);
        if (completed) this.completed.add(lessonId);
        else this.completed.delete(lessonId);
        this.write();
        return completed;
    }

    private read(): string[] {
        try {
            const parsed: unknown = JSON.parse(this.storage?.getItem(this.storageKey) ?? '[]');
            return Array.isArray(parsed)
                ? parsed.filter((id): id is string => typeof id === 'string')
                : [];
        } catch {
            return [];
        }
    }

    private write(): void {
        try {
            this.storage?.setItem(this.storageKey, JSON.stringify([...this.completed]));
        } catch {
            // Переполненное или запрещённое хранилище: отметка останется до перезагрузки
        }
    }
}
