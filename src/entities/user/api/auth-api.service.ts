import { Injectable, inject } from '@angular/core';

import { Observable, map } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import { AuthProvidersSchema, DemoAccount, OAuthProviderSlug } from '@shared/api/contracts';
import { BrowserService } from '@shared/stores/browser.store';

/**
 * OAuth — полный редирект браузера: бекенд сам ставит HttpOnly-cookie access_token.
 * Токенов в localStorage нет (XSS не может их украсть).
 */
@Injectable({ providedIn: 'root' })
export class AuthApiService extends BaseApiService {
    private readonly browser = inject(BrowserService);

    /**
     * consentVersion — принятая редакция согласия на обработку ПДн (LEGAL_VERSION):
     * сервер без неё вход не начинает и сохраняет её как доказательство согласия
     */
    getLoginUrl(provider: OAuthProviderSlug, consentVersion: string): string {
        const query = new URLSearchParams({ consent: consentVersion });
        return `${this.url(ApiPaths.AUTH.PROVIDER(provider))}?${query.toString()}`;
    }

    login(provider: OAuthProviderSlug, consentVersion: string): void {
        if (this.environment.demoMode) return;
        this.browser.navigateExternal(this.getLoginUrl(provider, consentVersion));
    }

    /** Способы входа, включённые на сервере, в порядке кнопок */
    providers(): Observable<OAuthProviderSlug[]> {
        return this.get(ApiPaths.AUTH.PROVIDERS, AuthProvidersSchema).pipe(
            map((response) => response.providers),
        );
    }

    /** Локальный endpoint, существует только в demo-транспорте. */
    demoLogin(account: DemoAccount): Observable<void> {
        return this.postNoContent(ApiPaths.DEMO.LOGIN, { account });
    }

    /** POST /auth/logout — 204, бекенд чистит cookie */
    logout(): Observable<void> {
        return this.postNoContent(ApiPaths.AUTH.LOGOUT, {});
    }

    /** DELETE /auth/account — 204, бекенд удаляет пользователя и чистит cookie */
    deleteAccount(): Observable<void> {
        return this.delete(ApiPaths.AUTH.ACCOUNT);
    }

    // refresh() удалён отсюда: им владеет только apiInterceptor (одна точка ротации токенов)
}
