import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AppPreferencesComponent } from '@widgets/app-preferences';

import { DeleteAccountComponent } from '@features/delete-account';

import { UserStore } from '@entities/user';

import { injectDemoMode } from '@shared/config/environment.config';

import { DemoSiteContentComponent } from './demo-site-content.component';

/**
 * Вкладка «Аккаунт». Порядок по частоте использования и риску:
 * сначала безопасные ежедневные настройки, «Удаление аккаунта» — последним (danger zone).
 */
@Component({
    selector: 'app-account-settings-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AppPreferencesComponent, DeleteAccountComponent, DemoSiteContentComponent],
    template: `
        <div class="account-settings">
            <app-app-preferences />
            @if (demoMode && isAdmin()) {
                <app-demo-site-content />
            }
            @if (!demoMode) {
                <app-delete-account />
            }
        </div>
    `,
    styles: `
        .account-settings {
            display: flex;
            flex-direction: column;
            gap: var(--unit-6);
        }
    `,
})
export class AccountSettingsPageComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly isAdmin = inject(UserStore).isAdmin;
}
