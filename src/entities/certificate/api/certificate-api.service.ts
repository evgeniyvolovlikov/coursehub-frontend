import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    Certificate,
    CertificateListSchema,
    CertificateSchema,
    MyCertificateState,
    MyCertificateStateSchema,
} from '@shared/api/contracts';

/** certificates.controller.ts: свои — вошедшим, проверка по коду — публично */
@Injectable({ providedIn: 'root' })
export class CertificateApiService extends BaseApiService {
    myState(slug: string): Observable<MyCertificateState> {
        return this.get(ApiPaths.COURSES.MY_CERTIFICATE(slug), MyCertificateStateSchema);
    }

    /** Идемпотентно: повтор вернёт уже выданный сертификат */
    issue(slug: string): Observable<Certificate> {
        return this.post(ApiPaths.COURSES.CERTIFICATE(slug), {}, CertificateSchema);
    }

    byCode(code: string): Observable<Certificate> {
        return this.get(ApiPaths.CERTIFICATES.BY_CODE(code), CertificateSchema);
    }

    mine(): Observable<Certificate[]> {
        return this.get(ApiPaths.CERTIFICATES.MINE, CertificateListSchema);
    }
}
