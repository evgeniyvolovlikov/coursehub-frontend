import { Injectable, InjectionToken, inject } from '@angular/core';

import { Observable, catchError, concat, defer, last, map, of, switchMap, tap } from 'rxjs';
import { z } from 'zod';

import { ApiPaths } from '../../api/api.paths';
import { BaseApiService } from '../../api/base-api.service';
import { injectDemoMode } from '../../config/environment.config';
import { LessonProgressStorage } from './lesson-progress.storage';

/**
 * Вошёл ли пользователь — функция, а не сигнал: ждёт загрузки сессии (GET /profile/me).
 * Подключается в app.config из UserStore; по умолчанию — гость (тесты, Storybook).
 */
export const PROGRESS_SESSION = new InjectionToken<() => Observable<boolean>>('PROGRESS_SESSION', {
    providedIn: 'root',
    factory: () => (): Observable<boolean> => of(false),
});

/** Урок из ответа API: id, сквозной номер и отметка сервера (есть только у вошедшего) */
export interface ProgressLesson {
    readonly id: string;
    readonly sequenceOrder: number;
    readonly isCompleted?: boolean;
}

const ToggleSchema = z.object({ completed: z.boolean() });

/**
 * Id урока из статической версии сайта (до перехода на API): отметки гостя, сделанные
 * тогда, хранятся в браузере под этими id и находятся по номеру урока.
 */
export function legacyLessonId(sequenceOrder: number): string {
    return `00000003-0000-4000-8000-${sequenceOrder.toString(16).padStart(12, '0')}`;
}

/**
 * Отметки «просмотрено». Вошедший — на сервере (isCompleted в ответах API). Гость — в
 * браузере (LessonProgressStorage). При первой загрузке курса после входа отметки гостя
 * переносятся в аккаунт: пройденное до входа не теряется.
 */
@Injectable({ providedIn: 'root' })
export class LessonProgressService extends BaseApiService {
    private readonly demoMode = injectDemoMode();
    private readonly local = inject(LessonProgressStorage);
    private readonly session = inject(PROGRESS_SESSION);

    /** Курсы, для которых отметки гостя уже перенесены за эту сессию */
    private readonly imported = new Set<string>();

    /** id уроков курса, отмеченных просмотренными */
    completedIds(
        slug: string,
        lessons: readonly ProgressLesson[],
    ): Observable<ReadonlySet<string>> {
        return this.session().pipe(
            switchMap((signedIn) =>
                signedIn ? this.serverSet(slug, lessons) : of(this.localSet(lessons)),
            ),
        );
    }

    /** Переключает отметку урока; ответ — новое состояние */
    toggle(lesson: ProgressLesson): Observable<boolean> {
        return this.session().pipe(
            switchMap((signedIn) =>
                signedIn ? this.toggleOnServer(lesson.id) : of(this.toggleLocal(lesson)),
            ),
        );
    }

    /** Выход из аккаунта или вход другим пользователем: перенос отметок — заново */
    reset(): void {
        this.imported.clear();
    }

    private isLocal(lesson: ProgressLesson): boolean {
        return (
            this.local.isCompleted(lesson.id) ||
            (!this.demoMode && this.local.isCompleted(legacyLessonId(lesson.sequenceOrder)))
        );
    }

    private localSet(lessons: readonly ProgressLesson[]): ReadonlySet<string> {
        return new Set(lessons.filter((lesson) => this.isLocal(lesson)).map(({ id }) => id));
    }

    private toggleLocal(lesson: ProgressLesson): boolean {
        // Старая отметка по номеру урока переезжает на id из API
        const legacy = legacyLessonId(lesson.sequenceOrder);
        if (!this.demoMode && this.local.isCompleted(legacy)) {
            this.local.toggle(legacy);
            if (!this.local.isCompleted(lesson.id)) this.local.toggle(lesson.id);
        }
        return this.local.toggle(lesson.id);
    }

    private toggleOnServer(lessonId: string): Observable<boolean> {
        return this.post(ApiPaths.COURSES.LESSON_PROGRESS(lessonId), {}, ToggleSchema).pipe(
            map(({ completed }) => completed),
        );
    }

    /** Отметки сервера плюс отметки гостя, отправленные по одной (запросы по очереди) */
    private serverSet(
        slug: string,
        lessons: readonly ProgressLesson[],
    ): Observable<ReadonlySet<string>> {
        const completed = new Set(lessons.filter((l) => l.isCompleted === true).map((l) => l.id));
        if (this.demoMode || this.imported.has(slug)) return of(completed);
        this.imported.add(slug);

        const missing = lessons.filter((l) => !completed.has(l.id) && this.isLocal(l));
        if (missing.length === 0) return of(completed);
        const requests = missing.map((lesson) =>
            defer(() =>
                this.toggleOnServer(lesson.id).pipe(
                    tap((done) => (done ? completed.add(lesson.id) : completed.delete(lesson.id))),
                    catchError(() => of(null)),
                ),
            ),
        );
        return concat(...requests).pipe(
            last(null, null),
            map(() => completed),
        );
    }
}
