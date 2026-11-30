import * as z from 'zod';

import { IdSchema, IsoDateSchema, nullable } from './common.contract';

/**
 * Комментарии под видеоуроками — зеркало CommentView бекенда (engagement.entity.ts).
 * Права на кнопки (permissions) считает сервер по comment-policy.ts: клиент их не выводит
 * сам, поэтому кнопки и проверки на сервере не расходятся.
 */

/** COMMENT_BODY_MAX_LENGTH бекенда и CHECK в БД */
export const COMMENT_BODY_MAX_LENGTH = 2000;

export const CommentStatusSchema = z.enum(['PUBLISHED', 'DELETED', 'HIDDEN']);

export const CommentAuthorSchema = z.object({
    id: IdSchema,
    username: z.string(),
    avatarUrl: nullable(z.string()),
});

export const CommentPermissionsSchema = z.object({
    canReply: z.boolean(),
    canEdit: z.boolean(),
    canDelete: z.boolean(),
    canRestore: z.boolean(),
});

export const CommentSchema = z.object({
    id: IdSchema,
    lessonId: IdSchema,
    /** Корень ветки; null — комментарий верхнего уровня */
    parentId: nullable(IdSchema),
    /** Кому ответили; «@имя» показывается, только если это не корень ветки */
    replyTo: nullable(z.object({ id: IdSchema, username: nullable(z.string()) })),
    /** null — аккаунт удалён или заглушка удалённого комментария */
    author: nullable(CommentAuthorSchema),
    /** null — удалён или скрыт: показывается заглушка */
    body: nullable(z.string()),
    status: CommentStatusSchema,
    likesCount: z.number().int().nonnegative(),
    likedByMe: z.boolean(),
    /** Опубликованные ответы ветки (у ответов — 0) */
    repliesCount: z.number().int().nonnegative(),
    editedAt: nullable(IsoDateSchema),
    createdAt: IsoDateSchema,
    permissions: CommentPermissionsSchema,
});

export const CommentThreadSchema = CommentSchema.extend({
    /** Первые ответы ветки по времени */
    replies: z.array(CommentSchema),
    /** Курсор «Ещё ответы»; null — ветка показана целиком */
    repliesCursor: nullable(z.string()),
});

/** GET /courses/lessons/:lessonId/comments — корни новые сверху */
export const LessonCommentPageSchema = z.object({
    items: z.array(CommentThreadSchema),
    nextCursor: nullable(z.string()),
});

/** GET /comments/:id/replies — ответы по порядку */
export const CommentRepliesPageSchema = z.object({
    items: z.array(CommentSchema),
    nextCursor: nullable(z.string()),
});

/** DELETE /comments/:id — null: комментарий пропал из ленты; иначе — заглушка ветки */
export const RemoveCommentResultSchema = z.object({
    comment: nullable(CommentSchema),
});

export const CommentLikeSummarySchema = z.object({
    likesCount: z.number().int().nonnegative(),
    likedByMe: z.boolean(),
});

export type CommentStatus = z.infer<typeof CommentStatusSchema>;
export type CommentAuthor = z.infer<typeof CommentAuthorSchema>;
export type CommentPermissions = z.infer<typeof CommentPermissionsSchema>;
export type LessonComment = z.infer<typeof CommentSchema>;
export type CommentThread = z.infer<typeof CommentThreadSchema>;
export type LessonCommentPage = z.infer<typeof LessonCommentPageSchema>;
export type CommentRepliesPage = z.infer<typeof CommentRepliesPageSchema>;
export type RemoveCommentResult = z.infer<typeof RemoveCommentResultSchema>;
export type CommentLikeSummary = z.infer<typeof CommentLikeSummarySchema>;

/** comment-body.dto.ts: создание, ответ и правка */
export interface CommentBodyDto {
    body: string;
}
