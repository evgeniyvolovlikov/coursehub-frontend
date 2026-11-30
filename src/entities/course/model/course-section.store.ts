import { Injectable, inject, signal } from '@angular/core';

import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import {
    CourseSectionEntity,
    CreateCourseSectionDto,
    ReplaceModuleRangesDto,
    ReplaceModuleRangesResult,
    UpdateCourseSectionDto,
} from '@shared/api/contracts';
import { createMutationState } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { CourseApiService } from '../api/course-api.service';

/**
 * Стор секций курса: create/update/delete + состояние для модалок.
 * Скелет курса (CourseDataStore) остаётся единым источником истины —
 * после мутаций вызывающий компонент перезагружает скелет.
 */
@Injectable()
export class CourseSectionStore {
    private readonly translate = injectTranslate();
    private readonly courseApi = inject(CourseApiService);

    private readonly mutation = createMutationState();
    /** Последняя сохранённая секция — можно использовать для подсветки в UI */
    private readonly lastSavedState = signal<CourseSectionEntity | null>(null);

    readonly mutating = this.mutation.pending;
    readonly error = this.mutation.error;
    readonly lastSaved = this.lastSavedState.asReadonly();

    clear(): void {
        this.mutation.clearError();
        this.lastSavedState.set(null);
    }

    /** POST /api/courses/:courseId/sections */
    createSection(courseId: string, dto: CreateCourseSectionDto): Observable<CourseSectionEntity> {
        return this.mutation.track(
            this.courseApi
                .createSection(courseId, dto)
                .pipe(tap((section) => this.lastSavedState.set(section))),
            this.translate('courseAdmin.errors.createSection'),
        );
    }

    /** PATCH /api/courses/sections/:id */
    updateSection(id: string, dto: UpdateCourseSectionDto): Observable<CourseSectionEntity> {
        return this.mutation.track(
            this.courseApi
                .updateSection(id, dto)
                .pipe(tap((section) => this.lastSavedState.set(section))),
            this.translate('courseAdmin.errors.updateSection'),
        );
    }

    /** DELETE /api/courses/sections/:id — уроки секции останутся, но потеряют привязку */
    deleteSection(id: string): Observable<void> {
        return this.mutation.track(
            this.courseApi.deleteSection(id),
            this.translate('courseAdmin.errors.deleteSection'),
        );
    }

    /** PUT /api/courses/:courseId/module-ranges — после успеха вызывающий перезагружает скелет */
    replaceModuleRanges(
        courseId: string,
        dto: ReplaceModuleRangesDto,
    ): Observable<ReplaceModuleRangesResult> {
        return this.mutation.track(
            this.courseApi.replaceModuleRanges(courseId, dto),
            this.translate('courseAdmin.errors.saveRanges'),
        );
    }
}
