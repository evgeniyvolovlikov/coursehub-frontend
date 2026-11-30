import * as z from 'zod';

import { IdSchema, IsoDateSchema, nullable } from './common.contract';

/**
 * «Продолжить с места» — зеркало playback.entity.ts бекенда. Откуда продолжить
 * (resumeSeconds) считает сервер по тем же правилам, что и плеер для localStorage.
 */

export const LessonPositionSchema = z.object({
    lessonId: IdSchema,
    positionSeconds: z.number().int().nonnegative(),
    durationSeconds: nullable(z.number().int().positive()),
    /** null — начать сначала (не начат или досмотрен) */
    resumeSeconds: nullable(z.number().int().nonnegative()),
    /** null — урок ещё не открывали */
    updatedAt: nullable(IsoDateSchema),
});

export const CourseResumeStateSchema = z.enum([
    'IN_PROGRESS',
    'NEXT_LESSON',
    'COMPLETED_LAST',
    'NOT_STARTED',
]);

export const CourseResumeSchema = z.object({
    state: CourseResumeStateSchema,
    lesson: nullable(
        z.object({ id: IdSchema, title: z.string(), sequenceOrder: z.number().int() }),
    ),
    resumeSeconds: nullable(z.number().int().nonnegative()),
    updatedAt: nullable(IsoDateSchema),
});

export interface SaveLessonPositionDto {
    positionSeconds: number;
    durationSeconds: number | null;
}

export type LessonPosition = z.infer<typeof LessonPositionSchema>;
export type CourseResumeState = z.infer<typeof CourseResumeStateSchema>;
export type CourseResume = z.infer<typeof CourseResumeSchema>;
