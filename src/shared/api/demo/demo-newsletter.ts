import * as z from 'zod';

import {
    DEMO_NEWSLETTER_EMAIL,
    DEMO_NEWSLETTER_ID,
    DEMO_NEWSLETTER_TOKEN,
} from '../../config/demo-feature.config';
import { NEWSLETTER_LIMITS, NewsletterCampaign } from '../contracts/newsletter.contract';
import { UserProfile } from '../contracts/profile.contract';
import { DemoCourseData } from './demo-course-data';
import { DemoResult, denied, invalid, missing, ok, unauthorized } from './demo-result';

const DraftSchema = z.strictObject({
    subject: z.string().trim().min(1).max(NEWSLETTER_LIMITS.SUBJECT_MAX_LENGTH),
    body: z.string().trim().min(1).max(NEWSLETTER_LIMITS.BODY_MAX_LENGTH),
});
const SubscribeSchema = z.strictObject({
    email: z.literal(DEMO_NEWSLETTER_EMAIL),
    locale: z.enum(['ru', 'en', 'zh']),
    consent: z.literal(true),
});
const ConfirmSchema = z.strictObject({ token: z.literal(DEMO_NEWSLETTER_TOKEN) });
const UnsubscribeSchema = ConfirmSchema.extend({ id: z.literal(DEMO_NEWSLETTER_ID) });

/** No email addresses, SMTP, recipients or external delivery. Only synthetic counts. */
export class DemoNewsletter {
    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
    ) {}

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
    ): DemoResult | null {
        if (!path.startsWith('/newsletter/')) return null;
        const state = this.data.newsletter;
        if (method === 'POST' && path === '/newsletter/subscribe') {
            if (!SubscribeSchema.safeParse(body).success) return invalid();
            if (state.subscription !== 'CONFIRMED') state.subscription = 'PENDING';
            this.save();
            return ok({ status: 'CONFIRMATION_SENT' });
        }
        if (method === 'POST' && path === '/newsletter/confirm') {
            if (
                !ConfirmSchema.safeParse(body).success ||
                !['PENDING', 'CONFIRMED'].includes(state.subscription)
            )
                return invalid();
            state.subscription = 'CONFIRMED';
            this.save();
            return ok({ status: 'CONFIRMED' });
        }
        if (method === 'POST' && path === '/newsletter/unsubscribe') {
            if (!UnsubscribeSchema.safeParse(body).success || state.subscription === 'NONE') {
                return invalid();
            }
            state.subscription = 'UNSUBSCRIBED';
            this.save();
            return ok({ status: 'UNSUBSCRIBED' });
        }
        if (!user) return unauthorized();
        if (user.role !== 'ADMIN') return denied();
        // Five fictional confirmed recipients make the campaign workflow immediately demonstrable.
        const confirmed = 5 + Number(state.subscription === 'CONFIRMED');
        if (method === 'GET' && path === '/newsletter/summary') {
            return ok({
                subscribers: {
                    pending: 2 + Number(state.subscription === 'PENDING'),
                    confirmed,
                    unsubscribed: 1 + Number(state.subscription === 'UNSUBSCRIBED'),
                },
                campaigns: state.campaigns,
                deliveryConfigured: false,
            });
        }
        if (method === 'POST' && path === '/newsletter/campaigns/test') {
            return DraftSchema.safeParse(body).success ? ok(null, 204) : invalid();
        }
        if (method === 'POST' && path === '/newsletter/campaigns') {
            const parsed = DraftSchema.safeParse(body);
            if (!parsed.success) return invalid();
            const now = new Date().toISOString();
            const campaign: NewsletterCampaign = {
                id: crypto.randomUUID(),
                subject: parsed.data.subject,
                status: 'SENT',
                recipientsTotal: confirmed,
                sentCount: confirmed,
                failedCount: 0,
                lastError: null,
                createdAt: now,
                finishedAt: now,
            };
            state.campaigns.unshift(campaign);
            this.save();
            return ok(campaign, 201);
        }
        const resume = /^\/newsletter\/campaigns\/([^/]+)\/resume$/.exec(path)?.[1];
        if (method === 'POST' && resume) {
            const campaign = state.campaigns.find((item) => item.id === resume);
            if (!campaign) return missing();
            if (campaign.status !== 'FAILED') return denied();
            campaign.status = 'SENT';
            campaign.sentCount = campaign.recipientsTotal;
            campaign.failedCount = 0;
            campaign.lastError = null;
            campaign.finishedAt = new Date().toISOString();
            this.save();
            return ok(campaign);
        }
        return missing();
    }
}
