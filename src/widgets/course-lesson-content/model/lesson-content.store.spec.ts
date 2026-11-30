import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { TranslocoService } from '@jsverse/transloco';
import { type Observable, Subject, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { CourseApiService, CourseDataStore } from '@entities/course';
import { LessonApiService } from '@entities/lesson';

import {
    type CourseSkeleton,
    type LessonDetail,
    LessonDetailSchema,
    type ToggleLessonProgressResponse,
} from '@shared/api/contracts';
import type { ProgressLesson } from '@shared/lib/progress';

import { lessonDetailResponse } from '../../../testing/fixtures/api-responses';
import { buildSkeleton, lessonId } from '../../../testing/fixtures/course-skeleton';
import { LessonContentStore } from './lesson-content.store';

const SLUG = 'modern-angular';

interface LessonApiFake {
    readonly getLessonDetail: (slug: string, id: string) => Observable<LessonDetail>;
    readonly toggleLessonProgress: (
        lesson: ProgressLesson,
    ) => Observable<ToggleLessonProgressResponse>;
}

interface Setup {
    readonly store: LessonContentStore;
    readonly data: CourseDataStore;
    readonly api: LessonApiFake;
}

const detail = (id: string): LessonDetail =>
    LessonDetailSchema.parse({ ...lessonDetailResponse, id });

const httpError = (status: number): HttpErrorResponse => new HttpErrorResponse({ status });

function setup(skeleton: CourseSkeleton, api: Partial<LessonApiFake> = {}): Setup {
    const lessonApi: LessonApiFake = {
        getLessonDetail: vi.fn((_slug: string, id: string) => of(detail(id))),
        toggleLessonProgress: vi.fn(() => of({ completed: true })),
        ...api,
    };
    TestBed.configureTestingModule({
        providers: [
            CourseDataStore,
            LessonContentStore,
            { provide: CourseApiService, useValue: { getCourseSkeleton: () => of(skeleton) } },
            { provide: LessonApiService, useValue: lessonApi },
        ],
    });
    const data = TestBed.inject(CourseDataStore);
    const store = TestBed.inject(LessonContentStore);
    data.load(SLUG);
    // effect стора реагирует на активный урок — в zoneless-тесте его запускает tick()
    TestBed.tick();
    return { store, data, api: lessonApi };
}

const message = (key: string): string => TestBed.inject(TranslocoService).translate(key);

/**
 * LessonContentStore — контент открытого урока и отметка «пройдено».
 * Ключевое: урок грузится сам при смене активного, двойной клик не делает двух
 * переключений, а ошибка отметки не прячет видео.
 */
describe('LessonContentStore', () => {
    it('загружает активный урок и перезагружает при переключении', () => {
        const { store, api } = setup(buildSkeleton([{ n: 1 }, { n: 2 }]));

        expect(api.getLessonDetail).toHaveBeenCalledWith(SLUG, lessonId(1));
        expect(store.lessonDetail()?.id).toBe(lessonId(1));

        store.selectLesson(lessonId(2));
        TestBed.tick();

        expect(api.getLessonDetail).toHaveBeenLastCalledWith(SLUG, lessonId(2));
        expect(store.lessonDetail()?.id).toBe(lessonId(2));
    });

    it.each([
        [401, 'lessonUi.errors.unauthorizedOpen'],
        [403, 'lessonUi.errors.forbidden'],
        [500, 'lessonUi.errors.load'],
    ])('ошибка %i при загрузке — своё сообщение', (status, key) => {
        const { store } = setup(buildSkeleton([{ n: 1 }]), {
            getLessonDetail: vi.fn(() => throwError(() => httpError(status))),
        });

        expect(store.lessonDetail()).toBeNull();
        expect(store.error()).toBe(message(key));
    });

    it('«Следующий урок» пропускает незаписанные', () => {
        const skeleton = buildSkeleton([{ n: 1 }, { n: 2, isReady: false }, { n: 3 }]);
        const { store } = setup(skeleton);

        expect(store.nextLesson()?.id).toBe(lessonId(3));
    });

    it('отметка «пройдено» обновляет скелет курса', () => {
        const { store, data } = setup(buildSkeleton([{ n: 1 }, { n: 2 }]));

        store.toggleCompleted();

        expect(data.progressStats().completedLessons).toBe(1);
        expect(store.isToggling()).toBe(false);
    });

    it('двойной клик по «пройдено» — один запрос, пока первый в полёте', () => {
        const response = new Subject<ToggleLessonProgressResponse>();
        const { store, api } = setup(buildSkeleton([{ n: 1 }]), {
            toggleLessonProgress: vi.fn(() => response),
        });

        store.toggleCompleted();
        store.toggleCompleted();
        expect(store.isToggling()).toBe(true);

        response.next({ completed: true });
        response.complete();

        expect(api.toggleLessonProgress).toHaveBeenCalledTimes(1);
        expect(store.isToggling()).toBe(false);
    });

    it('ошибка отметки не прячет урок: видео остаётся, ошибка — отдельно', () => {
        const { store } = setup(buildSkeleton([{ n: 1 }]), {
            toggleLessonProgress: vi.fn(() => throwError(() => httpError(401))),
        });

        store.toggleCompleted();

        expect(store.lessonDetail()?.id).toBe(lessonId(1));
        expect(store.error()).toBeNull();
        expect(store.progressError()).toBe(message('lessonUi.errors.unauthorizedProgress'));
    });
});
