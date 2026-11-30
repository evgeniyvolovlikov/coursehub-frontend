import * as z from 'zod';

import { CommentAuthorSchema } from './comment.contract';
import { IdSchema, IsoDateSchema, nullable } from './common.contract';

/**
 * Уведомления «вам ответили» — зеркало NotificationView бекенда (engagement.entity.ts).
 * Уведомления об удалённых и скрытых ответах сервер не отдаёт и не считает.
 */

export const NotificationTypeSchema = z.enum(['COMMENT_REPLY']);

export const NotificationSchema = z.object({
    id: IdSchema,
    type: NotificationTypeSchema,
    isRead: z.boolean(),
    createdAt: IsoDateSchema,
    /** Кто ответил; null — аккаунт удалён */
    actor: nullable(CommentAuthorSchema),
    /** Куда вести по клику */
    lesson: z.object({
        id: IdSchema,
        number: z.number().int(),
        title: z.string(),
        courseSlug: z.string(),
    }),
    comment: z.object({ id: IdSchema, excerpt: z.string() }),
});

/** GET /notifications — новые сверху */
export const NotificationPageSchema = z.object({
    items: z.array(NotificationSchema),
    nextCursor: nullable(z.string()),
});

/** GET /notifications/unread-count и ответы на отметку «прочитано» */
export const UnreadNotificationsCountSchema = z.object({
    unreadCount: z.number().int().nonnegative(),
});

export type NotificationType = z.infer<typeof NotificationTypeSchema>;
export type AppNotification = z.infer<typeof NotificationSchema>;
export type NotificationPage = z.infer<typeof NotificationPageSchema>;
export type UnreadNotificationsCount = z.infer<typeof UnreadNotificationsCountSchema>;
