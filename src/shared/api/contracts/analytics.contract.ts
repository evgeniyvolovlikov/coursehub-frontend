import * as z from 'zod';

import { IdSchema, IsoDateSchema } from './common.contract';

/** Своя аналитика — зеркало analytics.entity.ts бекенда */

export const ANALYTICS_EVENT_NAMES = [
    'PAGE_VIEW',
    'LESSON_OPEN',
    'VIDEO_START',
    'VIDEO_COMPLETE',
    'CERTIFICATE_DOWNLOAD',
    'SHARE',
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

/** ANALYTICS_RULE.MAX_BATCH бекенда */
export const ANALYTICS_MAX_BATCH = 20;

export interface AnalyticsEventDto {
    name: AnalyticsEventName;
    path: string;
    lessonId?: string | null;
    referrer?: string | null;
}

export const FunnelStepSchema = z.enum([
    'VISITORS',
    'LESSON_OPENERS',
    'VIDEO_STARTERS',
    'VIDEO_COMPLETERS',
    'SIGNUPS',
    'CERTIFICATES',
]);

const Count = z.number().int().nonnegative();

export const AnalyticsSummarySchema = z.object({
    range: z.object({ from: IsoDateSchema, to: IsoDateSchema, days: z.number().int().positive() }),
    totals: z.object({ pageViews: Count, visitors: Count }),
    daily: z.array(
        z.object({
            date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            pageViews: Count,
            visitors: Count,
        }),
    ),
    funnel: z.array(z.object({ step: FunnelStepSchema, count: Count })),
    topPages: z.array(z.object({ path: z.string(), views: Count })),
    topLessons: z.array(
        z.object({
            lessonId: IdSchema,
            title: z.string(),
            sequenceOrder: z.number().int(),
            opens: Count,
        }),
    ),
    referrers: z.array(z.object({ host: z.string(), visitors: Count })),
    /** Регистрации за период по способу входа (первый привязанный аккаунт), без админов */
    signupsByProvider: z
        .array(z.object({ provider: z.enum(['GITHUB', 'GOOGLE', 'YANDEX']), count: Count }))
        .default([]),
});

export type FunnelStep = z.infer<typeof FunnelStepSchema>;
export type AnalyticsSummary = z.infer<typeof AnalyticsSummarySchema>;
