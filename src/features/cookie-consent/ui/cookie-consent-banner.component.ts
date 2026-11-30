import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { RouteBuilder } from '@shared/config/routes.config';
import { CookieConsentStore } from '@shared/lib/consent';
import { ButtonComponent } from '@shared/ui/button';

/**
 * Уведомление о cookie внизу экрана. Необходимые cookie (вход) работают всегда; выбор
 * касается только своей статистики посещений. Две равноценные кнопки — без «тёмного
 * паттерна», когда отказ спрятан. Показывается только в браузере и пока выбора нет;
 * изменить выбор — на странице Политики cookie.
 */
@Component({
    selector: 'app-cookie-consent-banner',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, TranslocoPipe, ButtonComponent],
    template: `
        @if (store.needsChoice()) {
            <section
                class="cookie-banner"
                role="region"
                [attr.aria-label]="'cookies.banner.aria' | transloco"
            >
                <p class="cookie-banner__text">
                    {{ 'cookies.banner.text' | transloco }}
                    <a [routerLink]="policyLink">{{ 'cookies.banner.more' | transloco }}</a>
                </p>
                <div class="cookie-banner__actions">
                    <button
                        app-button
                        type="button"
                        variant="outline"
                        size="s"
                        (click)="store.acceptNecessaryOnly()"
                    >
                        {{ 'cookies.banner.necessary' | transloco }}
                    </button>
                    <button
                        app-button
                        type="button"
                        color="primary"
                        size="s"
                        (click)="store.accept()"
                    >
                        {{ 'cookies.banner.accept' | transloco }}
                    </button>
                </div>
            </section>
        }
    `,
    styleUrl: './cookie-consent-banner.component.scss',
})
export class CookieConsentBannerComponent {
    protected readonly store = inject(CookieConsentStore);
    protected readonly policyLink = RouteBuilder.LEGAL('cookies');
}
