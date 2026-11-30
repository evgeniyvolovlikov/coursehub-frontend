import { Injectable, computed, inject, signal } from '@angular/core';

import { Observable, tap } from 'rxjs';

import {
    CourseEntity,
    CourseProgressStats,
    CourseSkeleton,
    CourseSkeletonLesson,
    CourseSkeletonSection,
    CreateCourseDto,
    UpdateCourseDto,
} from '@shared/api/contracts';
import { createLatestRequest, createMutationState } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { CourseApiService } from '../api/course-api.service';

const PERCENT = 100;

const withCompletion =
    (lessonId: string, isCompleted: boolean) =>
    (lesson: CourseSkeletonLesson): CourseSkeletonLesson =>
        lesson.id === lessonId ? { ...lesson, isCompleted } : lesson;

/**
 * Данные страницы курса: скелет, прогресс (считается из скелета), активный урок.
 * Не root: провайдится в CoursePageComponent и ManageCourseComponent.
 */
@Injectable()
export class CourseDataStore {
    private readonly translate = injectTranslate();
    private readonly courseApi = inject(CourseApiService);

    private readonly courseState = signal<CourseSkeleton | null>(null);
    private readonly slugState = signal<string | null>(null);
    private readonly activeLessonIdState = signal<string | null>(null);
    private readonly errorState = signal<string | null>(null);

    private readonly skeletonRequest = createLatestRequest();
    private readonly mutation = createMutationState(this.errorState);

    readonly course = this.courseState.asReadonly();
    readonly slug = this.slugState.asReadonly();
    readonly activeLessonId = this.activeLessonIdState.asReadonly();
    readonly loading = this.skeletonRequest.loading;
    readonly saving = this.mutation.pending;
    readonly error = this.errorState.asReadonly();

    readonly sections = computed<CourseSkeletonSection[]>(() => this.courseState()?.sections ?? []);

    /** Уроки без секции — бекенд отдаёт их отдельным полем (см. course.contract.ts) */
    readonly unsectionedLessons = computed<CourseSkeletonLesson[]>(
        () => this.courseState()?.unsectionedLessons ?? [],
    );

    /**
     * Все уроки в порядке отображения: секции, затем «без раздела».
     * БЫЛО: только уроки из секций — прогресс в сайдбаре не совпадал с GET /progress
     * (бекенд считает ВСЕ уроки курса) и не мог дойти до 100%.
     */
    readonly lessons = computed<CourseSkeletonLesson[]>(() => [
        ...this.sections().flatMap((section) => section.lessons),
        ...this.unsectionedLessons(),
    ]);

    /** Формула 1:1 с get-course-progress.use-case.ts, но без запроса: toggle отражается мгновенно */
    readonly progressStats = computed<CourseProgressStats>(() => {
        const course = this.courseState();
        const lessons = this.lessons();
        const totalLessons = lessons.length;
        const completedLessons = lessons.filter((lesson) => lesson.isCompleted === true).length;

        return {
            courseId: course?.id ?? '',
            courseSlug: course?.slug ?? '',
            courseTitle: course?.title ?? '',
            totalLessons,
            completedLessons,
            percentage:
                totalLessons > 0 ? Math.round((completedLessons / totalLessons) * PERCENT) : 0,
        };
    });

    load(slug: string, force = false): void {
        if (this.slugState() !== slug) this.reset();
        if (!force && this.slugState() === slug && this.courseState()) return;

        this.errorState.set(null);

        this.skeletonRequest.run(this.courseApi.getCourseSkeleton(slug), {
            next: (course) => {
                this.slugState.set(slug);
                this.courseState.set(course);
                this.selectInitialLesson();
            },
            error: () => {
                this.slugState.set(null);
                this.errorState.set(this.translate('course.errors.load'));
            },
        });
    }

    clearCourse(): void {
        this.skeletonRequest.cancel();
        this.reset();
        this.errorState.set(null);
    }

    selectLesson(id: string): void {
        if (this.lessons().some((lesson) => lesson.id === id)) {
            this.activeLessonIdState.set(id);
        }
    }

    /** После успешного toggle на бекенде: правит скелет в обоих списках */
    setLessonCompletion(lessonId: string, isCompleted: boolean): void {
        const update = withCompletion(lessonId, isCompleted);
        this.courseState.update((course) =>
            course
                ? {
                      ...course,
                      sections: course.sections.map((section) => ({
                          ...section,
                          lessons: section.lessons.map(update),
                      })),
                      unsectionedLessons: course.unsectionedLessons.map(update),
                  }
                : course,
        );
    }

    // ─── ADMIN ──────────────────────────────────────────

    createCourse(dto: CreateCourseDto): Observable<CourseEntity> {
        return this.mutation.track(
            this.courseApi.createCourse(dto),
            this.translate('course.errors.create'),
        );
    }

    updateCourse(id: string, dto: UpdateCourseDto): Observable<CourseEntity> {
        return this.mutation.track(
            this.courseApi
                .updateCourse(id, dto)
                .pipe(tap((updated) => this.patchSkeleton(updated))),
            this.translate('course.errors.update'),
        );
    }

    private patchSkeleton(updated: CourseEntity): void {
        this.courseState.update((course) =>
            course && course.id === updated.id
                ? {
                      ...course,
                      slug: updated.slug,
                      title: updated.title,
                      description: updated.description,
                      isPublished: updated.isPublished,
                  }
                : course,
        );
    }

    /**
     * Среди записанных уроков: первый бесплатный непройденный → первый бесплатный → первый.
     * Записанных нет — первый урок (покажет заглушку «Урок в работе»).
     */
    private selectInitialLesson(): void {
        const lessons = this.lessons();
        const ready = lessons.filter((lesson) => lesson.isReady);
        const initial =
            ready.find((lesson) => lesson.isFree && !lesson.isCompleted) ??
            ready.find((lesson) => lesson.isFree) ??
            ready[0] ??
            lessons[0];

        if (initial) this.activeLessonIdState.set(initial.id);
    }

    private reset(): void {
        this.courseState.set(null);
        this.activeLessonIdState.set(null);
        this.slugState.set(null);
    }
}
