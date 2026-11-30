import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import { AnalyticsSummary, AnalyticsSummarySchema } from '@shared/api/contracts';

/** Дашборд аналитики — только админу (analytics.controller.ts) */
@Injectable({ providedIn: 'root' })
export class AnalyticsApiService extends BaseApiService {
    summary(days: number): Observable<AnalyticsSummary> {
        return this.get(ApiPaths.ANALYTICS.SUMMARY, AnalyticsSummarySchema, { days });
    }
}
