import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { ButtonComponent } from '@shared/ui/button';
import { IconComponent } from '@shared/ui/icon';

import { OAuthProviderConfig } from '../../config/oauth-providers';

/** Dumb: вся информация о провайдере приходит одним конфигом */
@Component({
    selector: 'app-oauth-provider-button',
    standalone: true,
    imports: [ButtonComponent, IconComponent, TranslocoPipe],
    templateUrl: './oauth-provider-button.component.html',
    styleUrl: './oauth-provider-button.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OauthProviderButtonComponent {
    readonly config = input.required<OAuthProviderConfig>();
    readonly disabled = input<boolean>(false);
    readonly clickButton = output<void>();
}
