import { Injectable, inject, signal } from '@angular/core';

import { getErrorMessage } from '@shared/api/api-error';
import { MyLikes } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { EngagementApiService } from '../api/engagement-api.service';

/**
 * «Понравилось» в личном кабинете: лайкнутые видеоуроки и статьи.
 * Не root: провайдится там, где показывается, и живёт вместе со страницей.
 */
@Injectable()
export class MyLikesStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(EngagementApiService);

    private readonly likesState = signal<MyLikes | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly request = createLatestRequest();

    /** null — ещё не загружены */
    readonly likes = this.likesState.asReadonly();
    readonly loading = this.request.loading;
    readonly error = this.errorState.asReadonly();

    load(): void {
        this.errorState.set(null);
        this.request.run(this.api.myLikes(), {
            next: (likes) => this.likesState.set(likes),
            error: (err: unknown) =>
                this.errorState.set(getErrorMessage(err, this.translate('likes.loadError'))),
        });
    }
}
