import * as z from 'zod';

import { IsoDateSchema, nullable } from './common.contract';
import { ArticleKindSchema } from './curriculum.contract';

/**
 * Вовлечённость — зеркало engagement.entity.ts бекенда. Счётчики ведут триггеры БД:
 * клиент их не досчитывает, а после лайка показывает значения из ответа сервера.
 * Просмотры — уникальные вошедшие пользователи без админов.
 */
export const EngagementSummarySchema = z.object({
    viewsCount: z.number().int().nonnegative(),
    likesCount: z.number().int().nonnegative(),
    /** У статьи всегда 0: комментарии только под видеоуроками */
    commentsCount: z.number().int().nonnegative(),
    likedByMe: z.boolean(),
    viewedByMe: z.boolean(),
});

export type EngagementSummary = z.infer<typeof EngagementSummarySchema>;

export type EngagementTarget = 'LESSON' | 'ARTICLE';

/** record-lesson-view.dto.ts: PUT /courses/lessons/:lessonId/view */
export interface RecordLessonViewDto {
    /** Реально проигранные секунды, без перемотки */
    watchedSeconds: number;
    /** Длительность из метаданных видео; сервер берёт её, только если в курсе 0 */
    durationSeconds: number | null;
}

/**
 * «Понравилось» в профиле: GET /likes/me — зеркало MyLikesView бекенда.
 * Уроки — только опубликованных курсов, статьи — только опубликованные; новые лайки
 * сверху, до 50 каждого типа, total — общее число.
 */
export const LikedLessonSchema = z.object({
    id: z.string(),
    /** Сквозной номер урока в курсе */
    number: z.number().int().nonnegative(),
    title: z.string(),
    durationSeconds: z.number().int().nonnegative(),
    courseSlug: z.string(),
    courseTitle: z.string(),
    /** «02» — модуль по диапазонам силлабуса; null — урок вне модулей */
    moduleNumber: nullable(z.string()),
    likedAt: IsoDateSchema,
});

export const LikedArticleSchema = z.object({
    id: z.string(),
    title: z.string(),
    /** «Гл-08»; null — статья без кода */
    code: nullable(z.string()),
    kind: nullable(ArticleKindSchema),
    readingTimeMinutes: z.number().int().nonnegative(),
    likedAt: IsoDateSchema,
});

/** total — все лайки этого типа; items — последние, не больше 50 */
export const MyLikesSchema = z.object({
    lessons: z.object({
        items: z.array(LikedLessonSchema),
        total: z.number().int().nonnegative(),
    }),
    articles: z.object({
        items: z.array(LikedArticleSchema),
        total: z.number().int().nonnegative(),
    }),
});

export type LikedLesson = z.infer<typeof LikedLessonSchema>;
export type LikedArticle = z.infer<typeof LikedArticleSchema>;
export type MyLikes = z.infer<typeof MyLikesSchema>;
