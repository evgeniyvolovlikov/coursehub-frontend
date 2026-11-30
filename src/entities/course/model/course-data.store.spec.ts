import { TestBed } from '@angular/core/testing';

import { TranslocoService } from '@jsverse/transloco';
import { type Observable, of, throwError } from 'rxjs';
import { type Mock, describe, expect, it, vi } from 'vitest';

import { type CourseSkeleton, CourseSkeletonSchema } from '@shared/api/contracts';

import { courseSkeletonResponse, uuid } from '../../../testing/fixtures/api-responses';
import { buildSkeleton, lessonId } from '../../../testing/fixtures/course-skeleton';
import { CourseApiService } from '../api/course-api.service';
import { CourseDataStore } from './course-data.store';

const SLUG = courseSkeletonResponse.slug;

interface Setup {
    readonly store: CourseDataStore;
    readonly getCourseSkeleton: Mock<() => Observable<CourseSkeleton>>;
}

/** Ответ API: скелет курса или ошибка запроса */
function respond(skeleton: CourseSkeleton | Error): Observable<CourseSkeleton> {
    return skeleton instanceof Error ? throwError(() => skeleton) : of(skeleton);
}

function setup(skeleton: CourseSkeleton | Error): Setup {
    const getCourseSkeleton = vi.fn(() => respond(skeleton));
    TestBed.configureTestingModule({
        providers: [
            CourseDataStore,
            { provide: CourseApiService, useValue: { getCourseSkeleton } },
        ],
    });
    return { store: TestBed.inject(CourseDataStore), getCourseSkeleton };
}

/**
 * CourseDataStore — данные страницы курса: скелет, активный урок и прогресс.
 * Главное поведение: студент сразу попадает на записанный урок, а прогресс
 * совпадает с формулой бэкенда и меняется без лишнего запроса.
 */
describe('CourseDataStore', () => {
    describe('урок, который открывается первым', () => {
        it('первый записанный бесплатный и ещё не пройденный', () => {
            const skeleton = buildSkeleton([
                { n: 1, isCompleted: true },
                { n: 2, isReady: false },
                { n: 3 },
            ]);
            const { store } = setup(skeleton);

            store.load(SLUG);

            expect(store.activeLessonId()).toBe(lessonId(3));
        });

        it('всё пройдено — первый записанный бесплатный', () => {
            const skeleton = buildSkeleton([
                { n: 1, isReady: false },
                { n: 2, isCompleted: true },
            ]);
            const { store } = setup(skeleton);

            store.load(SLUG);

            expect(store.activeLessonId()).toBe(lessonId(2));
        });

        it('ни одного записанного — первый урок (покажет заглушку «Урок в работе»)', () => {
            const skeleton = buildSkeleton([
                { n: 1, isReady: false },
                { n: 2, isReady: false },
            ]);
            const { store } = setup(skeleton);

            store.load(SLUG);

            expect(store.activeLessonId()).toBe(lessonId(1));
        });
    });

    it('прогресс считается по всем урокам, включая уроки без секции', () => {
        const { store } = setup(CourseSkeletonSchema.parse(courseSkeletonResponse));

        store.load(SLUG);

        expect(store.lessons()).toHaveLength(3);
        expect(store.progressStats()).toMatchObject({
            totalLessons: 3,
            completedLessons: 1,
            percentage: 33,
        });
    });

    it('отметка урока сразу меняет прогресс, без запроса', () => {
        const { store } = setup(buildSkeleton([{ n: 1 }, { n: 2 }]));
        store.load(SLUG);

        store.setLessonCompletion(lessonId(2), true);

        const lesson = store.lessons().find(({ id }) => id === lessonId(2));
        expect(lesson?.isCompleted).toBe(true);
        expect(store.progressStats().percentage).toBe(50);
    });

    it('selectLesson игнорирует урок не из этого курса', () => {
        const { store } = setup(buildSkeleton([{ n: 1 }, { n: 2 }]));
        store.load(SLUG);

        store.selectLesson(uuid(999));
        expect(store.activeLessonId()).toBe(lessonId(1));

        store.selectLesson(lessonId(2));
        expect(store.activeLessonId()).toBe(lessonId(2));
    });

    it('повторный load того же курса не делает запрос, force — делает', () => {
        const { store, getCourseSkeleton } = setup(buildSkeleton([{ n: 1 }]));

        store.load(SLUG);
        store.load(SLUG);
        expect(getCourseSkeleton).toHaveBeenCalledTimes(1);

        store.load(SLUG, true);
        expect(getCourseSkeleton).toHaveBeenCalledTimes(2);
    });

    it('ошибка загрузки — понятное сообщение, курс не выбран', () => {
        const { store } = setup(new Error('network'));
        const message = TestBed.inject(TranslocoService).translate('course.errors.load');

        store.load(SLUG);

        expect(store.course()).toBeNull();
        expect(store.slug()).toBeNull();
        expect(store.error()).toBe(message);
    });
});
