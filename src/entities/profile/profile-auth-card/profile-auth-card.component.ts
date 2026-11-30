import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { OAuthAccount, UserProfile } from '@shared/api/contracts';

import { AUTH_PROVIDER_LABELS } from '../model/profile.constants';

@Component({
    selector: 'app-profile-auth-card',
    imports: [TranslocoPipe],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './profile-auth-card.component.html',
    styleUrl: './profile-auth-card.component.scss',
})
export class ProfileAuthCardComponent {
    readonly profile = input.required<UserProfile>();

    readonly name = computed(() => {
        const profile = this.profile();
        const fullName = `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim();
        return fullName || profile.username;
    });

    /** Первый символ целиком (Array.from), а не половина суррогатной пары у эмодзи */
    readonly initial = computed(() => (Array.from(this.name())[0] ?? '?').toUpperCase());

    /** Ссылка на фото OAuth-провайдера устарела — показываем букву; новая ссылка — новая попытка */
    protected readonly photoFailed = linkedSignal({
        source: () => this.profile().avatarUrl,
        computation: () => false,
    });

    readonly avatarUrl = computed(() =>
        this.photoFailed() ? null : (this.profile().avatarUrl ?? null),
    );
    readonly accounts = computed<readonly OAuthAccount[]>(() => this.profile().accounts ?? []);

    protected readonly providerLabels = AUTH_PROVIDER_LABELS;

    protected getProviderLabel(account: OAuthAccount): string {
        return this.providerLabels[account.provider] ?? account.provider;
    }
}
