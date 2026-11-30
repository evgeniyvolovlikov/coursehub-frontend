import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '../api/api.paths';
import { BaseApiService } from '../api/base-api.service';
import { HealthResponse, HealthResponseSchema } from '../api/contracts';

/** HealthResponse больше не объявляется здесь — единственный источник в контракте */
@Injectable({ providedIn: 'root' })
export class HealthApiService extends BaseApiService {
    check(): Observable<HealthResponse> {
        return this.get(ApiPaths.HEALTH, HealthResponseSchema);
    }
}
