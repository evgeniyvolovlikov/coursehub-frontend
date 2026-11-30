import { describe, expect, it } from 'vitest';

import {
    DEMO_IMAGE_URL,
    DEMO_NEWSLETTER_EMAIL,
    DEMO_NEWSLETTER_ID,
    DEMO_NEWSLETTER_TOKEN,
} from '../../config/demo-feature.config';
import { AnalyticsSummarySchema } from '../contracts/analytics.contract';
import { CertificateSchema, MyCertificateStateSchema } from '../contracts/certificate.contract';
import { MyLikesSchema } from '../contracts/engagement.contract';
import { NewsletterSummarySchema } from '../contracts/newsletter.contract';
import { SupportReplyResultSchema, SupportTicketSchema } from '../contracts/support.contract';
import { seedDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { demoProfile } from './demo-session';

const admin = demoProfile('admin');
const student = demoProfile('student');
const author = demoProfile('author');
const seed = seedDemoCourses();
const course = seed.courses[0]!;
const coursePath = '/courses/' + course.slug;

describe('complete public demo', () => {
    it('issues a local certificate only after completion, with an idempotent code', () => {
        const api = new DemoCourses(null, true);
        const path = coursePath + '/certificate';
        expect(api.handle('POST', path, {}, student)?.status).toBe(403);
        for (const lesson of seed.lessons.filter((item) => item.courseId === course.id)) {
            expect(
                api.handle('POST', '/courses/lessons/' + lesson.id + '/progress', {}, student)
                    ?.status,
            ).toBe(200);
        }
        expect(
            MyCertificateStateSchema.parse(api.handle('GET', path + '/me', null, student)?.body)
                .eligible,
        ).toBe(true);
        const result = CertificateSchema.parse(api.handle('POST', path, {}, student)?.body);
        expect(result.recipientName).toContain('DEMO');
        expect(api.handle('POST', path, {}, student)?.body).toEqual(result);
        expect(api.handle('POST', path, {}, admin)?.status).toBe(403);
        expect(api.handle('GET', '/certificates/' + result.code, null, null)?.body).toEqual(result);
        expect(api.handle('GET', '/certificates/me', null, author)?.body).toEqual([]);
    });

    it('supports a local ticket, admin reply and owner-only history', () => {
        const api = new DemoCourses(null, true);
        const path = '/support/tickets';
        const ticket = SupportTicketSchema.parse(
            api.handle(
                'POST',
                path,
                {
                    category: 'QUESTION',
                    subject: 'Demo question',
                    body: 'A synthetic support question.',
                    locale: 'ru',
                },
                student,
            )?.body,
        );
        expect(api.handle('GET', path, null, student)?.status).toBe(403);
        expect(
            api.handle('POST', path + '/' + ticket.id + '/reply', { reply: 'Answer' }, student)
                ?.status,
        ).toBe(403);
        const reply = SupportReplyResultSchema.parse(
            api.handle('POST', path + '/' + ticket.id + '/reply', { reply: 'Answer' }, admin)?.body,
        );
        expect(reply.emailSent).toBe(false);
        expect(reply.ticket.status).toBe('ANSWERED');
        expect(api.handle('GET', path + '/me', null, author)?.body).toEqual([]);
        expect(api.handle('GET', path + '/me', null, student)?.body).toContainEqual(
            SupportTicketSchema.parse(reply.ticket),
        );
        expect(api.handle('POST', path + '/' + ticket.id + '/close', {}, admin)?.status).toBe(200);
    });

    it('simulates newsletter delivery without accepting real addresses', () => {
        const api = new DemoCourses(null, true);
        const dto = { email: DEMO_NEWSLETTER_EMAIL, locale: 'ru', consent: true };
        expect(
            api.handle(
                'POST',
                '/newsletter/subscribe',
                { ...dto, email: 'not-demo@example.org' },
                null,
            )?.status,
        ).toBe(400);
        expect(api.handle('POST', '/newsletter/subscribe', dto, null)?.status).toBe(200);
        expect(
            api.handle('POST', '/newsletter/confirm', { token: DEMO_NEWSLETTER_TOKEN }, null)
                ?.status,
        ).toBe(200);
        const draft = { subject: 'Demo campaign', body: 'Synthetic message' };
        expect(api.handle('POST', '/newsletter/campaigns', draft, student)?.status).toBe(403);
        expect(api.handle('POST', '/newsletter/campaigns', draft, admin)?.status).toBe(201);
        const summary = NewsletterSummarySchema.parse(
            api.handle('GET', '/newsletter/summary', null, admin)?.body,
        );
        expect(summary.deliveryConfigured).toBe(false);
        expect(summary.campaigns[0]).toMatchObject({ status: 'SENT', sentCount: 6 });
        expect(
            api.handle(
                'POST',
                '/newsletter/unsubscribe',
                { id: DEMO_NEWSLETTER_ID, token: DEMO_NEWSLETTER_TOKEN },
                null,
            )?.status,
        ).toBe(200);
    });

    it('returns synthetic analytics only for admins', () => {
        const api = new DemoCourses(null, true);
        expect(api.handle('GET', '/analytics/summary', null, student)?.status).toBe(403);
        const summary = AnalyticsSummarySchema.parse(
            api.handle('GET', '/analytics/summary', null, admin, new URLSearchParams({ days: '7' }))
                ?.body,
        );
        expect(summary.daily).toHaveLength(7);
        expect(summary.range.days).toBe(7);
    });

    it('supports article placeholders and favorites without external media', () => {
        const api = new DemoCourses(null, true);
        const path = '/articles/' + seed.articles[0]!.article.id;
        const blocks = [
            { type: 'IMAGE', data: { url: DEMO_IMAGE_URL, alt: 'Demo', caption: null } },
        ];
        expect(api.handle('PATCH', path, { blocks }, admin)?.status).toBe(200);
        expect(
            api.handle(
                'PATCH',
                path,
                {
                    blocks: [
                        {
                            ...blocks[0],
                            data: { ...blocks[0]!.data, url: 'https://example.org/image.png' },
                        },
                    ],
                },
                admin,
            )?.status,
        ).toBe(400);
        expect(api.handle('PUT', path + '/like', {}, student)?.body).toMatchObject({
            likedByMe: true,
            likesCount: 1,
        });
        expect(
            MyLikesSchema.parse(api.handle('GET', '/likes/me', null, student)?.body).articles.total,
        ).toBe(1);
        expect(api.handle('DELETE', path + '/like', {}, student)?.body).toMatchObject({
            likedByMe: false,
            likesCount: 0,
        });
    });
});
