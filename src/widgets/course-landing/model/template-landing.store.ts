import { Injectable, computed, inject, signal } from '@angular/core';

import { of, switchMap } from 'rxjs';

import { CourseApiService } from '@entities/course';

import { type CourseSkeleton } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { DEMO_PRIMARY_COURSE_ID } from '@shared/config/demo-template.config';
import { RouteBuilder } from '@shared/config/routes.config';

@Injectable()
export class TemplateLandingStore {
    private readonly api = inject(CourseApiService);
    private readonly request = createLatestRequest();
    private readonly courseState = signal<CourseSkeleton | null>(null);

    readonly course = this.courseState.asReadonly();
    readonly loading = this.request.loading;
    readonly failed = signal(false);
    readonly courseRoute = computed(() => {
        const course = this.course();
        return course ? RouteBuilder.COURSE_DETAILS(course.slug) : null;
    });
    readonly groups = computed(() => {
        const course = this.course();
        if (!course) return [];
        const sections = [...course.sections].sort((a, b) => a.orderIndex - b.orderIndex);
        const groups = sections.map((section) => ({
            id: section.id,
            title: section.title,
            number: section.moduleNumber,
            lessons: [...section.lessons].sort((a, b) => a.sequenceOrder - b.sequenceOrder),
        }));
        if (course.unsectionedLessons.length) {
            groups.push({
                id: 'unsectioned',
                title: '',
                number: null,
                lessons: [...course.unsectionedLessons].sort(
                    (a, b) => a.sequenceOrder - b.sequenceOrder,
                ),
            });
        }
        return groups.map((group) => ({
            ...group,
            durationSeconds: group.lessons.reduce((sum, lesson) => sum + lesson.durationSeconds, 0),
        }));
    });
    readonly totals = computed(() => {
        const groups = this.groups();
        const lessons = groups.flatMap((group) => group.lessons);
        return {
            lessons: lessons.length,
            durationSeconds: lessons.reduce((sum, lesson) => sum + lesson.durationSeconds, 0),
        };
    });

    constructor() {
        this.load();
    }

    load(): void {
        this.failed.set(false);
        this.courseState.set(null);
        this.request.run(
            this.api.listPublished().pipe(
                switchMap((courses) => {
                    const primary = courses.find((course) => course.id === DEMO_PRIMARY_COURSE_ID);
                    return primary ? this.api.getCourseSkeleton(primary.slug) : of(null);
                }),
            ),
            {
                next: (course) => this.courseState.set(course),
                error: () => this.failed.set(true),
            },
        );
    }
}
