import { Injectable, inject } from '@angular/core';

import { Observable, map, switchMap, throwError } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    CourseEntity,
    CourseEntitySchema,
    CourseListItem,
    CourseListSchema,
    CourseModerationAction,
    CourseProgressStats,
    CourseProgressStatsSchema,
    CoursePurchase,
    CoursePurchaseSchema,
    CourseSectionEntity,
    CourseSectionEntitySchema,
    CourseSkeleton,
    CourseSkeletonSchema,
    CreateCourseDto,
    CreateCourseSectionDto,
    ReplaceModuleRangesDto,
    ReplaceModuleRangesResult,
    ReplaceModuleRangesResultSchema,
    UpdateCourseDto,
    UpdateCourseSectionDto,
} from '@shared/api/contracts';
import { LessonProgressService } from '@shared/lib/progress';

@Injectable({ providedIn: 'root' })
export class CourseApiService extends BaseApiService {
    private readonly progress = inject(LessonProgressService);

    listPublished(): Observable<CourseListItem[]> {
        return this.get(ApiPaths.COURSES.ROOT, CourseListSchema);
    }

    /** Только локальный Mock API: все курсы для демонстрационного ADMIN. */
    listDemoManaged(): Observable<CourseListItem[]> {
        if (!this.environment.demoMode) {
            return throwError(() => new Error('Demo mode is required'));
        }
        return this.get(ApiPaths.DEMO.MANAGED_COURSES, CourseListSchema);
    }

    listOwned(): Observable<CourseListItem[]> {
        return this.get(ApiPaths.COURSES.OWNED, CourseListSchema);
    }

    listLibrary(): Observable<CourseListItem[]> {
        return this.get(ApiPaths.COURSES.LIBRARY, CourseListSchema);
    }

    demoPurchase(id: string): Observable<CoursePurchase> {
        return this.post(ApiPaths.COURSES.DEMO_PURCHASE(id), {}, CoursePurchaseSchema);
    }

    listPending(): Observable<CourseListItem[]> {
        return this.get(ApiPaths.COURSES.MODERATION_PENDING, CourseListSchema);
    }

    moderateCourse(id: string, action: CourseModerationAction): Observable<CourseEntity> {
        return this.post(ApiPaths.COURSES.MODERATION(id), { action }, CourseEntitySchema);
    }

    /**
     * GET /api/courses/:slug — публично. Отметки «просмотрено»: вошедшему — с сервера
     * (isCompleted приходит с cookie), гостю — из браузера.
     */
    getCourseSkeleton(slug: string): Observable<CourseSkeleton> {
        return this.get(ApiPaths.COURSES.BY_SLUG(slug), CourseSkeletonSchema).pipe(
            switchMap((course) => {
                const lessons = [
                    ...course.sections.flatMap((section) => section.lessons),
                    ...course.unsectionedLessons,
                ];
                return this.progress.completedIds(slug, lessons).pipe(
                    map((completed) => {
                        const mark = <T extends { id: string }>(lesson: T): T => ({
                            ...lesson,
                            isCompleted: completed.has(lesson.id),
                        });
                        return {
                            ...course,
                            sections: course.sections.map((section) => ({
                                ...section,
                                lessons: section.lessons.map(mark),
                            })),
                            unsectionedLessons: course.unsectionedLessons.map(mark),
                        };
                    }),
                );
            }),
        );
    }

    /** GET /api/courses/:slug/progress — 401 без cookie */
    getCourseProgress(slug: string): Observable<CourseProgressStats> {
        return this.get(ApiPaths.COURSES.PROGRESS(slug), CourseProgressStatsSchema);
    }

    createCourse(dto: CreateCourseDto): Observable<CourseEntity> {
        return this.post(ApiPaths.COURSES.ROOT, dto, CourseEntitySchema);
    }

    updateCourse(id: string, dto: UpdateCourseDto): Observable<CourseEntity> {
        return this.patch(ApiPaths.COURSES.BY_ID(id), dto, CourseEntitySchema);
    }

    deleteCourse(id: string): Observable<void> {
        return this.delete(ApiPaths.COURSES.BY_ID(id));
    }

    createSection(courseId: string, dto: CreateCourseSectionDto): Observable<CourseSectionEntity> {
        return this.post(ApiPaths.COURSES.SECTIONS(courseId), dto, CourseSectionEntitySchema);
    }

    updateSection(id: string, dto: UpdateCourseSectionDto): Observable<CourseSectionEntity> {
        return this.patch(ApiPaths.COURSES.SECTION(id), dto, CourseSectionEntitySchema);
    }

    /** 204; 409 — секция является модулем (сначала уберите её из диапазонов) */
    deleteSection(id: string): Observable<void> {
        return this.delete(ApiPaths.COURSES.SECTION(id));
    }

    /**
     * PUT /courses/:courseId/module-ranges — ADMIN, все модули разом. Секции вне списка
     * перестают быть модулями; сервер пересчитывает модуль каждого урока по его номеру.
     * 400 — список нарушений (дыры, пересечения, порядок, уроки вне модулей).
     */
    replaceModuleRanges(
        courseId: string,
        dto: ReplaceModuleRangesDto,
    ): Observable<ReplaceModuleRangesResult> {
        return this.put(
            ApiPaths.COURSES.MODULE_RANGES(courseId),
            dto,
            ReplaceModuleRangesResultSchema,
        );
    }
}
