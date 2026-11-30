import { type CourseSkeleton, CourseSkeletonSchema } from '@shared/api/contracts';

import { courseSkeletonResponse, uuid } from './api-responses';

export interface LessonSpec {
    readonly n: number;
    readonly isFree?: boolean;
    readonly isReady?: boolean;
    readonly isCompleted?: boolean;
}

/** id урока n в скелете из buildSkeleton */
export const lessonId = (n: number): string => uuid(100 + n);

function buildLesson({
    n,
    isFree = true,
    isReady = true,
    isCompleted = false,
}: LessonSpec): object {
    return {
        ...courseSkeletonResponse.sections[0]?.lessons[0],
        id: lessonId(n),
        sequenceOrder: n,
        title: `Урок ${n}`,
        isFree,
        isReady,
        isCompleted,
    };
}

/**
 * Скелет курса из одной секции: уроки задаются номером и флагами (записан, бесплатный,
 * пройден), остальные поля — из фикстуры. Проходит через CourseSkeletonSchema, как ответ API.
 */
export function buildSkeleton(lessons: readonly LessonSpec[]): CourseSkeleton {
    return CourseSkeletonSchema.parse({
        ...courseSkeletonResponse,
        sections: [{ ...courseSkeletonResponse.sections[0], lessons: lessons.map(buildLesson) }],
        unsectionedLessons: [],
    });
}
