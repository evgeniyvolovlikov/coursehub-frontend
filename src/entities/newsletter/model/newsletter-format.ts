import type { NewsletterCampaign, NewsletterCampaignStatus } from '@shared/api/contracts';

/** Статус выпуска — ключ словаря */
export const CAMPAIGN_STATUS_LABEL_KEY: Readonly<Record<NewsletterCampaignStatus, string>> = {
    SENDING: 'newsletterAdmin.status.SENDING',
    SENT: 'newsletterAdmin.status.SENT',
    FAILED: 'newsletterAdmin.status.FAILED',
};

/** Доля обработанных получателей, 0–100; без получателей — 100 */
export function campaignProgress(campaign: NewsletterCampaign): number {
    if (campaign.recipientsTotal === 0) return 100;
    const done = campaign.sentCount + campaign.failedCount;
    return Math.min(100, Math.round((done / campaign.recipientsTotal) * 100));
}

export function hasSendingCampaign(campaigns: readonly NewsletterCampaign[]): boolean {
    return campaigns.some((campaign) => campaign.status === 'SENDING');
}

const DATE_TIME: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
};

/** «24 окт., 18:30» в формате языка интерфейса */
export function formatCampaignDate(iso: string, lang: string): string {
    return new Intl.DateTimeFormat(lang, DATE_TIME).format(new Date(iso));
}
