import * as z from 'zod';

import { IdSchema, IsoDateSchema } from './common.contract';

/** Обращения в поддержку — зеркало support.entity.ts бекенда */

export const SUPPORT_CATEGORIES = ['QUESTION', 'BUG', 'ACCOUNT', 'OTHER'] as const;
export const SUPPORT_STATUSES = ['OPEN', 'ANSWERED', 'CLOSED'] as const;

/** SUPPORT_RULE бекенда */
export const SUPPORT_LIMITS = {
    SUBJECT_MIN_LENGTH: 3,
    SUBJECT_MAX_LENGTH: 120,
    BODY_MIN_LENGTH: 10,
    BODY_MAX_LENGTH: 4000,
    REPLY_MAX_LENGTH: 4000,
    MAX_OPEN_PER_USER: 3,
} as const;

export const SupportCategorySchema = z.enum(SUPPORT_CATEGORIES);
export const SupportStatusSchema = z.enum(SUPPORT_STATUSES);

export const SupportTicketSchema = z.object({
    id: IdSchema,
    /** Короткий номер для писем: первые 8 символов id */
    number: z.string(),
    category: SupportCategorySchema,
    subject: z.string(),
    body: z.string(),
    status: SupportStatusSchema,
    reply: z.string().nullable(),
    repliedAt: IsoDateSchema.nullable(),
    createdAt: IsoDateSchema,
});

export const AdminSupportTicketSchema = SupportTicketSchema.extend({
    /** username — из профиля, его может не быть */
    // Почту пользователей сайт не хранит: null — ответ только на сайте
    author: z.object({ email: z.string().nullable(), username: z.string().nullable() }),
});

const Count = z.number().int().nonnegative();

export const SupportTicketPageSchema = z.object({
    items: z.array(AdminSupportTicketSchema),
    counts: z.object({ OPEN: Count, ANSWERED: Count, CLOSED: Count }),
});

export const SupportReplyResultSchema = z.object({
    ticket: AdminSupportTicketSchema,
    /** false — ответ сохранён, но письмо пользователю не ушло (SMTP) */
    emailSent: z.boolean(),
});

export type SupportCategory = z.infer<typeof SupportCategorySchema>;
export type SupportStatus = z.infer<typeof SupportStatusSchema>;
export type SupportTicket = z.infer<typeof SupportTicketSchema>;
export type AdminSupportTicket = z.infer<typeof AdminSupportTicketSchema>;
export type SupportTicketPage = z.infer<typeof SupportTicketPageSchema>;
export type SupportReplyResult = z.infer<typeof SupportReplyResultSchema>;

export interface CreateSupportTicketDto {
    category: SupportCategory;
    subject: string;
    body: string;
    /** Язык интерфейса: на нём придёт письмо с ответом */
    locale: 'ru' | 'en' | 'zh';
}
