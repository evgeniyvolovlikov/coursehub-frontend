import { Injectable, inject, signal } from '@angular/core';

import { Observable, tap } from 'rxjs';

import { getErrorMessage } from '@shared/api/api-error';
import {
    CourseSkeletonLesson,
    CreateLessonDto,
    LessonDetail,
    LessonEntity,
    UpdateLessonDto,
} from '@shared/api/contracts';
import { createLatestRequest, createMutationState } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { LessonApiService } from '../api/lesson-api.service';
import { toSkeletonLesson } from './lesson.mapper';

const bySequence = (a: CourseSkeletonLesson, b: CourseSkeletonLesson): number =>
    a.sequenceOrder - b.sequenceOrder;

@Injectable()
export class LessonAdminStore {
    private readonly translate = injectTranslate();
    private readonly lessonApi = inject(LessonApiService);

    private readonly lessonsState = signal<CourseSkeletonLesson[]>([]);
    private readonly detailState = signal<LessonDetail | null>(null);
    private readonly errorState = signal<string | null>(null);

    private readonly detailRequest = createLatestRequest();
    private readonly mutation = createMutationState(this.errorState);

    readonly lessons = this.lessonsState.asReadonly();
    readonly editingLesson = this.detailState.asReadonly();
    readonly isDetailLoading = this.detailRequest.loading;
    readonly mutating = this.mutation.pending;
    readonly error = this.errorState.asReadonly();

    setLessons(lessons: readonly CourseSkeletonLesson[]): void {
        this.lessonsState.set([...lessons].sort(bySequence));
        this.errorState.set(null);
    }

    loadLessonDetail(slug: string, lessonId: string): void {
        this.errorState.set(null);
        this.detailState.set(null);

        this.detailRequest.run(this.lessonApi.getLessonDetail(slug, lessonId), {
            next: (detail) => this.detailState.set(detail),
            error: (err: unknown) =>
                this.errorState.set(
                    getErrorMessage(err, this.translate('lessonAdmin.errors.load')),
                ),
        });
    }

    clearLessonDetail(): void {
        this.detailRequest.cancel();
        this.detailState.set(null);
    }

    createLesson(courseId: string, dto: CreateLessonDto): Observable<LessonEntity> {
        return this.mutation.track(
            this.lessonApi.createLesson(courseId, dto).pipe(tap((lesson) => this.upsert(lesson))),
            this.translate('lessonAdmin.errors.create'),
        );
    }

    updateLesson(id: string, dto: UpdateLessonDto): Observable<LessonEntity> {
        return this.mutation.track(
            this.lessonApi.updateLesson(id, dto).pipe(tap((lesson) => this.upsert(lesson))),
            this.translate('lessonAdmin.errors.update'),
        );
    }

    deleteLesson(id: string): Observable<void> {
        return this.mutation.track(
            this.lessonApi.deleteLesson(id).pipe(
                tap(() => {
                    this.lessonsState.update((items) => items.filter((item) => item.id !== id));
                    if (this.detailState()?.id === id) this.clearLessonDetail();
                }),
            ),
            this.translate('lessonAdmin.errors.delete'),
        );
    }

    private upsert(lesson: LessonEntity): void {
        this.lessonsState.update((items) => {
            const previous = items.find((item) => item.id === lesson.id);
            const next = toSkeletonLesson(lesson, previous);
            const rest = items.filter((item) => item.id !== lesson.id);
            return [...rest, next].sort(bySequence);
        });
    }
}
