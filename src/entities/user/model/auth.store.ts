import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Observable, catchError, finalize, map, of, switchMap, tap } from 'rxjs';

import { DemoAccount, OAuthProviderSlug } from '@shared/api/contracts';
import { injectDemoMode } from '@shared/config/environment.config';
import { RouteBuilder } from '@shared/config/routes.config';

import { AuthApiService } from '../api/auth-api.service';
import { UserStore } from './user.store';

/**
 * Яндекс ID обязателен на сервере в production (GitHub и Google там запрещены 149-ФЗ) —
 * показываем его, если список способов входа не загрузился
 */
const FALLBACK_PROVIDERS: readonly OAuthProviderSlug[] = ['yandex'];

/**
 * Какие способы входа показываем в UI. Только Яндекс ID: с 07.07.2026 российским сайтам
 * нельзя пускать пользователей через иностранные сервисы (199-ФЗ, ст. 13.55 КоАП).
 * Бэкенд GitHub и Google сохранил (в production их ключи запрещены env-валидацией),
 * но даже если сервер их вернёт — например, локально с ключами GitHub — кнопок не будет.
 */
const UI_PROVIDERS: ReadonlySet<OAuthProviderSlug> = new Set<OAuthProviderSlug>(['yandex']);

@Injectable({ providedIn: 'root' })
export class AuthStore {
    private readonly demoMode = injectDemoMode();
    private readonly authApi = inject(AuthApiService);
    private readonly userStore = inject(UserStore);
    private readonly router = inject(Router);

    private readonly redirectingState = signal<OAuthProviderSlug | null>(null);
    /** null — список ещё не загружен */
    private readonly providersState = signal<readonly OAuthProviderSlug[] | null>(null);
    private providersRequested = false;

    readonly isAuthenticated = this.userStore.isAuthenticated;
    readonly isAdmin = this.userStore.isAdmin;
    readonly profile = this.userStore.profile;
    readonly redirecting = this.redirectingState.asReadonly();
    readonly providers = this.providersState.asReadonly();

    /**
     * Способы входа с сервера — один раз за сессию вкладки (ключи меняются только деплоем).
     * Сервер недоступен — показываем Яндекс ID. В любом случае — только UI_PROVIDERS.
     */
    loadProviders(): void {
        if (this.providersRequested) return;
        this.providersRequested = true;
        this.authApi.providers().subscribe({
            next: (providers) =>
                this.providersState.set(providers.filter((provider) => UI_PROVIDERS.has(provider))),
            error: () => {
                this.providersRequested = false;
                this.providersState.set(FALLBACK_PROVIDERS);
            },
        });
    }

    /** consentVersion — редакция согласия на обработку ПДн, отмеченного в окне входа */
    login(provider: OAuthProviderSlug, consentVersion: string): void {
        this.redirectingState.set(provider);
        this.authApi.login(provider, consentVersion);
    }

    demoLogin(account: DemoAccount): Observable<boolean> {
        if (!this.demoMode) return of(false);
        return this.authApi.demoLogin(account).pipe(switchMap(() => this.initializeSession()));
    }

    /**
     * После OAuth-колбэка. БЫЛО: load().subscribe() и сразу navigate — страница курса
     * рендерилась гостевой и мигала. СТАЛО: вызывающий ждёт завершения.
     */
    initializeSession(): Observable<boolean> {
        this.redirectingState.set(null);
        // load() не эмитит ошибок (гость = null), поэтому catchError не нужен
        return this.userStore.load().pipe(map((profile) => profile !== null));
    }

    /**
     * БЫЛО: локальный стейт чистился только в tap — при ошибке logout (сеть, 401 на
     * протухшей cookie) пользователь оставался «залогиненным» в UI.
     * СТАЛО: finalize — локальная сессия сбрасывается в любом исходе.
     */
    logout(): Observable<void> {
        return this.authApi.logout().pipe(
            catchError(() => of(undefined)),
            finalize(() => this.endLocalSession()),
        );
    }

    /** DELETE /auth/account. Ошибку пробрасываем: аккаунт НЕ удалён — UI должен это показать */
    deleteAccount(): Observable<void> {
        return this.authApi.deleteAccount().pipe(tap(() => this.endLocalSession()));
    }

    private endLocalSession(): void {
        this.userStore.clear();
        void this.router.navigateByUrl(RouteBuilder.HOME());
    }
}
