import * as z from 'zod';

import { CertificateSchema } from '../contracts/certificate.contract';
import { NewsletterCampaignSchema } from '../contracts/newsletter.contract';
import { SupportTicketSchema } from '../contracts/support.contract';
import { demoProfile } from './demo-session';

export const StoredCertificateSchema = CertificateSchema.extend({
    userId: z.uuid(),
    courseId: z.uuid(),
});

export const StoredSupportSchema = SupportTicketSchema.extend({ userId: z.uuid() });

export const DemoNewsletterSchema = z.object({
    subscription: z.enum(['NONE', 'PENDING', 'CONFIRMED', 'UNSUBSCRIBED']),
    campaigns: z.array(NewsletterCampaignSchema),
});

export function seedDemoNewsletter(): z.infer<typeof DemoNewsletterSchema> {
    return { subscription: 'NONE', campaigns: [] };
}

export function seedDemoSupport(): z.infer<typeof StoredSupportSchema>[] {
    return [
        {
            id: '00000000-0000-4000-8000-000000000911',
            number: '00000000',
            userId: demoProfile('student').userId,
            category: 'QUESTION',
            subject: 'Демонстрационное обращение',
            body: 'Здесь будет вопрос студента по учебной платформе.',
            status: 'OPEN',
            reply: null,
            repliedAt: null,
            createdAt: '2026-01-01T10:00:00.000Z',
        },
    ];
}
