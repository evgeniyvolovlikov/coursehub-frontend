import { Injectable } from '@angular/core';

import { Observable, map } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    type CampaignDraftDto,
    ConfirmResultSchema,
    type NewsletterCampaign,
    NewsletterCampaignSchema,
    type NewsletterSummary,
    NewsletterSummarySchema,
    type SubscribeDto,
    SubscribeResultSchema,
    UnsubscribeResultSchema,
} from '@shared/api/contracts';

/** Рассылка (newsletter.controller.ts бекенда) */
@Injectable({ providedIn: 'root' })
export class NewsletterApiService extends BaseApiService {
    /** Письмо со ссылкой подтверждения; ответ одинаковый для уже подписанного адреса */
    subscribe(dto: SubscribeDto): Observable<void> {
        return this.post(ApiPaths.NEWSLETTER.SUBSCRIBE, dto, SubscribeResultSchema).pipe(
            map(() => undefined),
        );
    }

    confirm(token: string): Observable<void> {
        return this.post(ApiPaths.NEWSLETTER.CONFIRM, { token }, ConfirmResultSchema).pipe(
            map(() => undefined),
        );
    }

    unsubscribe(id: string, token: string): Observable<void> {
        return this.post(
            ApiPaths.NEWSLETTER.UNSUBSCRIBE,
            { id, token },
            UnsubscribeResultSchema,
        ).pipe(map(() => undefined));
    }

    /* ---------- Админ ---------- */

    summary(): Observable<NewsletterSummary> {
        return this.get(ApiPaths.NEWSLETTER.SUMMARY, NewsletterSummarySchema);
    }

    /** Тестовое письмо на email админа */
    sendTest(draft: CampaignDraftDto): Observable<void> {
        return this.postNoContent(ApiPaths.NEWSLETTER.CAMPAIGN_TEST, draft);
    }

    /** Выпуск всем подтверждённым: возвращается в статусе SENDING, письма уходят в фоне */
    start(draft: CampaignDraftDto): Observable<NewsletterCampaign> {
        return this.post(ApiPaths.NEWSLETTER.CAMPAIGNS, draft, NewsletterCampaignSchema);
    }

    resume(id: string): Observable<NewsletterCampaign> {
        return this.post(ApiPaths.NEWSLETTER.CAMPAIGN_RESUME(id), {}, NewsletterCampaignSchema);
    }
}
