import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Subject, catchError, exhaustMap, finalize, of, tap } from 'rxjs';

import { CourseDataStore } from '@entities/course';
import { LessonApiService } from '@entities/lesson';

import { apiStatusOf } from '@shared/api/api-error';
import { CourseSkeletonLesson, LessonDetail } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';
import {
    findNearestReadyLesson,
    findNextReadyLesson,
} from '@shared/lib/curriculum/lesson-readiness';
import type { ProgressLesson } from '@shared/lib/progress';

/** Ключи словаря; текст 403 бекенда не показываем: там lessonId вместо названия курса */
const LESSON_ERRORS = {
    UNAUTHORIZED_OPEN: 'lessonUi.errors.unauthorizedOpen',
    UNAUTHORIZED_PROGRESS: 'lessonUi.errors.unauthorizedProgress',
    FORBIDDEN: 'lessonUi.errors.forbidden',
    LOAD: 'lessonUi.errors.load',
    PROGRESS: 'lessonUi.errors.progress',
} as const;

/**
 * Стор контента урока (виджет). Реагирует на activeLessonId из CourseDataStore.
 * Провайдится на CoursePageComponent.
 */
@Injectable()
export class LessonContentStore {
    private readonly translate = injectTranslate();
    private readonly dataStore = inject(CourseDataStore);
    private readonly lessonApi = inject(LessonApiService);

    private readonly detailState = signal<LessonDetail | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly progressErrorState = signal<string | null>(null);
    private readonly togglingState = signal(false);

    private readonly detailRequest = createLatestRequest();

    /**
     * БЫЛО: toggleCompleted() делал `lessonApi.toggle(id).subscribe()` без отмены и
     * без защиты от двойного клика: два быстрых клика = два toggle = состояние не изменилось,
     * а ответы могли прийти в любом порядке.
     * СТАЛО: поток команд с exhaustMap — пока запрос в полёте, новые клики игнорируются.
     */
    private readonly toggleCommand$ = new Subject<ProgressLesson>();

    readonly lessonDetail = this.detailState.asReadonly();
    readonly isLoading = this.detailRequest.loading;
    readonly error = this.errorState.asReadonly();
    /** Отдельно от ошибки загрузки: неудачный toggle не должен скрывать видео урока */
    readonly progressError = this.progressErrorState.asReadonly();
    readonly isToggling = this.togglingState.asReadonly();
    readonly activeLessonId = this.dataStore.activeLessonId;

    readonly activeSkeleton = computed<CourseSkeletonLesson | null>(() => {
        const id = this.dataStore.activeLessonId();
        return this.dataStore.lessons().find((lesson) => lesson.id === id) ?? null;
    });

    /** «Следующий урок» ведёт только на записанные: незаписанные пропускаются */
    readonly nextLesson = computed<CourseSkeletonLesson | null>(() => {
        const id = this.dataStore.activeLessonId();
        return id ? findNextReadyLesson(this.dataStore.lessons(), id) : null;
    });

    /** Для заглушки «Урок в работе»: ближайший записанный урок */
    readonly nearestReadyLesson = computed<CourseSkeletonLesson | null>(() =>
        findNearestReadyLesson(this.dataStore.lessons(), this.dataStore.activeLessonId()),
    );

    constructor() {
        // Зависимости effect — только activeLessonId и slug; всё остальное в untracked
        effect(() => {
            const id = this.dataStore.activeLessonId();
            const slug = this.dataStore.slug();
            untracked(() => (id && slug ? this.loadDetail(slug, id) : this.resetDetail()));
        });

        this.toggleCommand$
            .pipe(
                exhaustMap((lesson) => {
                    this.togglingState.set(true);
                    this.progressErrorState.set(null);

                    return this.lessonApi.toggleLessonProgress(lesson).pipe(
                        tap(({ completed }) =>
                            this.dataStore.setLessonCompletion(lesson.id, completed),
                        ),
                        catchError((err: unknown) => {
                            this.progressErrorState.set(
                                this.translate(
                                    apiStatusOf(err) === 401
                                        ? LESSON_ERRORS.UNAUTHORIZED_PROGRESS
                                        : LESSON_ERRORS.PROGRESS,
                                ),
                            );
                            return of(null);
                        }),
                        finalize(() => this.togglingState.set(false)),
                    );
                }),
                // Стор живёт столько же, сколько CoursePageComponent
                takeUntilDestroyed(),
            )
            .subscribe();
    }

    selectLesson(id: string): void {
        this.dataStore.selectLesson(id);
    }

    /** Перечитать открытый урок: после входа доступ и отметка «просмотрено» могли измениться */
    reload(): void {
        const id = this.dataStore.activeLessonId();
        const slug = this.dataStore.slug();
        if (id && slug) this.loadDetail(slug, id);
    }

    toggleCompleted(): void {
        const id = this.dataStore.activeLessonId();
        const lesson = this.dataStore.lessons().find((l) => l.id === id);
        if (lesson) this.toggleCommand$.next(lesson);
    }

    private loadDetail(slug: string, id: string): void {
        this.detailState.set(null);
        this.errorState.set(null);
        this.progressErrorState.set(null);

        this.detailRequest.run(this.lessonApi.getLessonDetail(slug, id), {
            next: (detail) => this.detailState.set(detail),
            error: (err: unknown) => {
                const statusCode = apiStatusOf(err);
                this.errorState.set(
                    this.translate(
                        statusCode === 401
                            ? LESSON_ERRORS.UNAUTHORIZED_OPEN
                            : statusCode === 403
                              ? LESSON_ERRORS.FORBIDDEN
                              : LESSON_ERRORS.LOAD,
                    ),
                );
            },
        });
    }

    private resetDetail(): void {
        this.detailRequest.cancel();
        this.detailState.set(null);
        this.errorState.set(null);
    }
}
