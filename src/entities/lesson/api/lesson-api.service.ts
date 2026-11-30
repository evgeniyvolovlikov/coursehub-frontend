import { Injectable, inject } from '@angular/core';

import { Observable, map, switchMap } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    CreateLessonDto,
    LessonDetail,
    LessonDetailSchema,
    LessonEntity,
    LessonEntitySchema,
    ToggleLessonProgressResponse,
    UpdateLessonDto,
} from '@shared/api/contracts';
import { LessonProgressService, type ProgressLesson } from '@shared/lib/progress';

@Injectable({ providedIn: 'root' })
export class LessonApiService extends BaseApiService {
    private readonly progress = inject(LessonProgressService);

    /** GET /api/courses/:slug/lessons/:lessonId; отметка гостя — из браузера */
    getLessonDetail(slug: string, lessonId: string): Observable<LessonDetail> {
        return this.get(ApiPaths.COURSES.LESSON_DETAIL(slug, lessonId), LessonDetailSchema).pipe(
            switchMap((lesson) =>
                this.progress
                    .completedIds(slug, [lesson])
                    .pipe(
                        map((completed) => ({ ...lesson, isCompleted: completed.has(lesson.id) })),
                    ),
            ),
        );
    }

    /**
     * «Просмотрено»: вошедшему — POST /api/courses/lessons/:id/progress (toggle), гостю —
     * отметка в браузере. Ответ — новое состояние.
     */
    toggleLessonProgress(lesson: ProgressLesson): Observable<ToggleLessonProgressResponse> {
        return this.progress.toggle(lesson).pipe(map((completed) => ({ completed })));
    }

    createLesson(courseId: string, dto: CreateLessonDto): Observable<LessonEntity> {
        return this.post(ApiPaths.COURSES.LESSONS(courseId), dto, LessonEntitySchema);
    }

    updateLesson(lessonId: string, dto: UpdateLessonDto): Observable<LessonEntity> {
        return this.patch(ApiPaths.COURSES.LESSON(lessonId), dto, LessonEntitySchema);
    }

    /** 204 */
    deleteLesson(lessonId: string): Observable<void> {
        return this.delete(ApiPaths.COURSES.LESSON(lessonId));
    }
}
