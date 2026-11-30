import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LanguageSwitcherComponent } from '@features/switch-language';

import { UserStore } from '@entities/user';

import { injectDemoMode } from '@shared/config/environment.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { LanguageStore } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { LogoComponent } from '@shared/ui/logo';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { DEMO_LANDING_NAV, LANDING_ANCHORS, LANDING_NAV } from '../../../model/landing.content';

/**
 * Шапка лендинга: логотип, якоря секций и переключатель языка.
 * Кнопки «Начать бесплатно» здесь нет — главное действие есть в hero и финальном CTA,
 * а на мобильном переключатель языка — единственный контрол шапки.
 */
@Component({
    selector: 'app-landing-header',
    standalone: true,
    imports: [RouterLink, LogoComponent, LanguageSwitcherComponent, ButtonComponent, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().header;
        <header class="landing-header">
            <app-logo />
            <!-- На планшете и мобильном навигация скрыта, переключатель языка остаётся -->
            <nav
                class="landing-header__nav"
                [attr.aria-label]="tr.navLabel"
            >
                @for (item of nav; track item.id) {
                    <a
                        class="landing-header__link"
                        [routerLink]="[]"
                        [fragment]="item.fragment"
                    >
                        {{ tr.nav[item.id] }}
                    </a>
                }
                @if (demoMode) {
                    <a
                        class="landing-header__link"
                        [routerLink]="[]"
                        [fragment]="anchors.price"
                    >
                        {{ 'templateLanding.price' | transloco }}
                    </a>
                }
            </nav>
            @if (demoMode) {
                @if (user?.isAuthenticated()) {
                    <a
                        app-button
                        variant="outline"
                        [routerLink]="routes.ACCOUNT_OVERVIEW()"
                    >
                        {{ 'header.profile' | transloco }}
                    </a>
                } @else {
                    <button
                        app-button
                        type="button"
                        (click)="user?.openAuthModal()"
                    >
                        {{ 'header.login' | transloco }}
                    </button>
                }
            }
            @if (languages.canSwitch) {
                <app-language-switcher class="landing-header__lang" />
            }
        </header>
    `,
    styleUrl: './landing-header.component.scss',
})
export class LandingHeaderComponent {
    protected readonly t = inject(LandingI18n).t;
    protected readonly demoMode = injectDemoMode();
    protected readonly user = this.demoMode ? inject(UserStore) : null;
    protected readonly routes = RouteBuilder;
    protected readonly anchors = LANDING_ANCHORS;
    protected readonly nav = this.demoMode ? DEMO_LANDING_NAV : LANDING_NAV;
    /** Один включённый язык — переключателя нет */
    protected readonly languages = inject(LanguageStore);
}
