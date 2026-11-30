import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    effect,
    inject,
    model,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TranslocoPipe } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import { AuthStore } from '@entities/user';

import { DemoAccount, OAuthProviderSlug } from '@shared/api/contracts';
import { injectDemoMode } from '@shared/config/environment.config';
import { LEGAL_VERSION } from '@shared/config/legal.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { ButtonComponent } from '@shared/ui/button';
import { CheckboxComponent } from '@shared/ui/checkbox';
import { ModalComponent } from '@shared/ui/modal';

import { OAUTH_PROVIDER_CONFIG, OAuthProviderConfig } from '../config/oauth-providers';
import { OauthProviderButtonComponent } from './oauth-provider-button/oauth-provider-button.component';

/**
 * Окно входа. Согласие на обработку ПДн — отдельной отметкой, не отмеченной заранее
 * (ст. 9 152-ФЗ): пока его нет, кнопки входа неактивны. Принятая редакция (LEGAL_VERSION)
 * уходит на сервер в ?consent= и сохраняется там как доказательство согласия.
 * Ссылки на документы открываются в новой вкладке — окно входа не теряется.
 */
@Component({
    selector: 'app-auth-by-oauth',
    standalone: true,
    imports: [
        ModalComponent,
        OauthProviderButtonComponent,
        CheckboxComponent,
        TranslocoPipe,
        ButtonComponent,
    ],
    templateUrl: './auth-by-oauth.component.html',
    styleUrl: './auth-by-oauth.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthByOauthComponent {
    private readonly authStore = inject(AuthStore);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly demoAccounts: readonly DemoAccount[] = ['student', 'author', 'admin'];
    protected readonly demoPending = signal(false);
    protected readonly demoFailed = signal(false);

    protected readonly demoMode = injectDemoMode();
    readonly isOpen = model<boolean>(false);

    /** Кнопки — по списку с сервера; пока он грузится, список пуст (окно показывает загрузку) */
    protected readonly providers = computed((): OAuthProviderConfig[] =>
        (this.authStore.providers() ?? []).map((slug) => OAUTH_PROVIDER_CONFIG[slug]),
    );
    protected readonly providersLoading = computed(() => this.authStore.providers() === null);
    protected readonly redirecting = this.authStore.redirecting;

    /** Каждое открытие окна — заново: согласие даётся осознанно, а не «запоминается» */
    protected readonly consentGiven = signal(false);
    protected readonly consentLink = RouteBuilder.LEGAL('consent');
    protected readonly privacyLink = RouteBuilder.LEGAL('privacy');

    constructor() {
        // Список способов входа нужен только при открытом окне: не грузим его каждому гостю
        effect(() => {
            if (this.isOpen() && !this.demoMode) this.authStore.loadProviders();
            else this.consentGiven.set(false);
        });
    }

    protected loginDemo(account: DemoAccount): void {
        if (!this.demoMode || this.demoPending()) return;
        this.demoFailed.set(false);
        this.demoPending.set(true);
        this.authStore
            .demoLogin(account)
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                finalize(() => this.demoPending.set(false)),
            )
            .subscribe({
                next: (authenticated) => {
                    this.demoFailed.set(!authenticated);
                    if (authenticated) this.isOpen.set(false);
                },
                error: () => this.demoFailed.set(true),
            });
    }

    protected login(provider: OAuthProviderSlug): void {
        if (this.demoMode || !this.consentGiven()) return;
        this.authStore.login(provider, LEGAL_VERSION);
    }
}
