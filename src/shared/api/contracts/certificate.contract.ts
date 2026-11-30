import * as z from 'zod';

import { IsoDateSchema, nullable } from './common.contract';

/**
 * Сертификаты о прохождении курса — зеркало certificate.entity.ts бекенда.
 * Право получить сертификат (все уроки, не админ) решает сервер: клиент лишь
 * показывает баннер, когда по локальному прогрессу курс пройден.
 */

/** CERTIFICATE_CODE_ALPHABET бекенда: без 0/O/1/I/L; XXXX-XXXX-XXXX */
export const CERTIFICATE_CODE_PATTERN =
    /^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/;

export const CertificateSchema = z.object({
    code: z.string().regex(CERTIFICATE_CODE_PATTERN),
    /** Снимок на момент выдачи: смена имени в профиле документ не меняет */
    recipientName: z.string(),
    courseTitle: z.string(),
    /** Текущий slug курса — для ссылки «перейти к курсу» */
    courseSlug: z.string(),
    /** Сколько уроков было в курсе при выдаче */
    lessonsCount: z.number().int().positive(),
    issuedAt: IsoDateSchema,
});

export const CertificateListSchema = z.array(CertificateSchema);

export const CertificateBlockReasonSchema = z.enum(['ADMIN', 'NOT_COMPLETED']);

export const MyCertificateStateSchema = z.object({
    eligible: z.boolean(),
    /** null — можно получить или уже получен */
    reason: nullable(CertificateBlockReasonSchema),
    completedLessons: z.number().int().nonnegative(),
    totalLessons: z.number().int().nonnegative(),
    certificate: nullable(CertificateSchema),
});

export type Certificate = z.infer<typeof CertificateSchema>;
export type CertificateBlockReason = z.infer<typeof CertificateBlockReasonSchema>;
export type MyCertificateState = z.infer<typeof MyCertificateStateSchema>;
