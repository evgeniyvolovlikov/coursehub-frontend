import { Injectable, computed, inject, signal } from '@angular/core';

import { getErrorMessage } from '@shared/api/api-error';
import { Certificate } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { CertificateApiService } from '../api/certificate-api.service';

/**
 * «Мои сертификаты»: список в личном кабинете и проверка «это мой сертификат»
 * на публичной странице. Не root: провайдится там, где нужен.
 */
@Injectable()
export class MyCertificatesStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(CertificateApiService);

    private readonly itemsState = signal<Certificate[] | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly request = createLatestRequest();

    /** null — ещё не загружены */
    readonly items = this.itemsState.asReadonly();
    readonly loading = this.request.loading;
    readonly error = this.errorState.asReadonly();
    readonly codes = computed(() => new Set((this.itemsState() ?? []).map((item) => item.code)));

    load(): void {
        this.errorState.set(null);
        this.request.run(this.api.mine(), {
            next: (items) => this.itemsState.set(items),
            error: (err: unknown) =>
                this.errorState.set(
                    getErrorMessage(err, this.translate('certificate.list.loadError')),
                ),
        });
    }

    reset(): void {
        this.request.cancel();
        this.itemsState.set(null);
        this.errorState.set(null);
    }
}
