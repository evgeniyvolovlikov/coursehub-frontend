import { describe, expect, it } from 'vitest';

import type { NewsletterCampaign } from '@shared/api/contracts';

import { campaignProgress, hasSendingCampaign } from './newsletter-format';

const campaign = (patch: Partial<NewsletterCampaign>): NewsletterCampaign => ({
    id: '0f8b2c4e-1d2a-4b3c-9d8e-7f6a5b4c3d2e',
    subject: 'Выпуск',
    status: 'SENDING',
    recipientsTotal: 200,
    sentCount: 0,
    failedCount: 0,
    lastError: null,
    createdAt: '2026-10-26T12:00:00.000Z',
    finishedAt: null,
    ...patch,
});

describe('newsletter-format', () => {
    it('прогресс — отправленные и неудачные от числа получателей', () => {
        expect(campaignProgress(campaign({ sentCount: 49, failedCount: 1 }))).toBe(25);
        expect(campaignProgress(campaign({ recipientsTotal: 0 }))).toBe(100);
        // Подписчики, подтвердившие адрес во время выпуска, могут дать больше 100 %
        expect(campaignProgress(campaign({ recipientsTotal: 2, sentCount: 3 }))).toBe(100);
    });

    it('есть ли выпуск в процессе отправки', () => {
        expect(hasSendingCampaign([campaign({ status: 'SENT' })])).toBe(false);
        expect(hasSendingCampaign([campaign({ status: 'SENT' }), campaign({})])).toBe(true);
    });
});
