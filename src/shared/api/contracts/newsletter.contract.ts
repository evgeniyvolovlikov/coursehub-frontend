import * as z from 'zod';

import { IdSchema, IsoDateSchema } from './common.contract';

/** Рассылка (этап 15) — зеркало newsletter.entity.ts бекенда */

export const NEWSLETTER_LOCALES = ['ru', 'en', 'zh'] as const;
export type NewsletterLocale = (typeof NEWSLETTER_LOCALES)[number];

/** NEWSLETTER_RULE бекенда */
export const NEWSLETTER_LIMITS = {
    EMAIL_MAX_LENGTH: 254,
    SUBJECT_MAX_LENGTH: 150,
    BODY_MAX_LENGTH: 20_000,
} as const;

export interface SubscribeDto {
    email: string;
    locale: NewsletterLocale;
    /** Согласие на рассылку — сервер принимает только true */
    consent: true;
}

export interface CampaignDraftDto {
    subject: string;
    body: string;
}

/** Ответ одинаковый для нового и уже подписанного адреса */
export const SubscribeResultSchema = z.object({ status: z.literal('CONFIRMATION_SENT') });
export const ConfirmResultSchema = z.object({ status: z.literal('CONFIRMED') });
export const UnsubscribeResultSchema = z.object({ status: z.literal('UNSUBSCRIBED') });

export const NewsletterCampaignStatusSchema = z.enum(['SENDING', 'SENT', 'FAILED']);

const Count = z.number().int().nonnegative();

export const NewsletterCampaignSchema = z.object({
    id: IdSchema,
    subject: z.string(),
    status: NewsletterCampaignStatusSchema,
    recipientsTotal: Count,
    sentCount: Count,
    failedCount: Count,
    lastError: z.string().nullable(),
    createdAt: IsoDateSchema,
    finishedAt: IsoDateSchema.nullable(),
});

export const NewsletterSummarySchema = z.object({
    subscribers: z.object({ pending: Count, confirmed: Count, unsubscribed: Count }),
    campaigns: z.array(NewsletterCampaignSchema),
    /** false — SMTP на сервере не настроен, письма никуда не уходят */
    deliveryConfigured: z.boolean(),
});

export type NewsletterCampaignStatus = z.infer<typeof NewsletterCampaignStatusSchema>;
export type NewsletterCampaign = z.infer<typeof NewsletterCampaignSchema>;
export type NewsletterSummary = z.infer<typeof NewsletterSummarySchema>;
