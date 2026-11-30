import * as z from 'zod';

import { IdSchema, IsoDateSchema, nullable } from './common.contract';

/**
 * Отзывы о курсе — зеркало review.entity.ts бекенда. Права на кнопки (permissions) и
 * «могу ли я оставить отзыв» (me) считает сервер: порог прогресса клиент не дублирует.
 */

/** REVIEW_RULE.BODY_MAX_LENGTH бекенда и CHECK в БД */
export const REVIEW_BODY_MAX_LENGTH = 2000;

export const REVIEW_RATINGS = [1, 2, 3, 4, 5] as const;

export const ReviewRatingSchema = z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
]);

/** Премодерация: PENDING — ждёт проверки, PUBLISHED — виден всем, HIDDEN — отклонён */
export const ReviewStatusSchema = z.enum(['PENDING', 'PUBLISHED', 'HIDDEN']);

export const ReviewSchema = z.object({
    id: IdSchema,
    rating: ReviewRatingSchema,
    /** null — отзыв только оценкой */
    body: nullable(z.string()),
    status: ReviewStatusSchema,
    /** null — аккаунт удалён */
    author: nullable(
        z.object({ id: IdSchema, username: z.string(), avatarUrl: nullable(z.string()) }),
    ),
    editedAt: nullable(IsoDateSchema),
    createdAt: IsoDateSchema,
    permissions: z.object({
        canEdit: z.boolean(),
        canHide: z.boolean(),
        canRestore: z.boolean(),
    }),
});

/** Может ли вошедший оставить отзыв, и его собственный отзыв */
export const MyReviewStateSchema = z.object({
    canReview: z.boolean(),
    /** ADMIN — автор курса; NOT_ENOUGH_PROGRESS — пройдено меньше requiredLessons */
    reason: nullable(z.enum(['ADMIN', 'NOT_ENOUGH_PROGRESS'])),
    completedLessons: z.number().int().nonnegative(),
    requiredLessons: z.number().int().positive(),
    review: nullable(ReviewSchema),
});

/** GET /courses/:slug/reviews/summary — только опубликованные отзывы */
export const CourseReviewSummarySchema = z.object({
    courseId: IdSchema,
    count: z.number().int().nonnegative(),
    /** Средняя с одним знаком; null — отзывов нет */
    average: nullable(z.number()),
    distribution: z.object({
        '1': z.number().int().nonnegative(),
        '2': z.number().int().nonnegative(),
        '3': z.number().int().nonnegative(),
        '4': z.number().int().nonnegative(),
        '5': z.number().int().nonnegative(),
    }),
    /** null — гость */
    me: nullable(MyReviewStateSchema),
});

/** GET /courses/:slug/reviews — новые сверху */
export const ReviewPageSchema = z.object({
    items: z.array(ReviewSchema),
    nextCursor: nullable(z.string()),
});

export type ReviewRating = z.infer<typeof ReviewRatingSchema>;
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;
export type CourseReview = z.infer<typeof ReviewSchema>;
export type MyReviewState = z.infer<typeof MyReviewStateSchema>;
export type CourseReviewSummary = z.infer<typeof CourseReviewSummarySchema>;
export type ReviewPage = z.infer<typeof ReviewPageSchema>;

/** save-review.dto.ts: PUT /courses/:slug/reviews/me */
export interface SaveReviewDto {
    rating: ReviewRating;
    /** '' — только оценка */
    body: string;
}
