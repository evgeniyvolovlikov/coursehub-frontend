import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { SubscribeNewsletterComponent } from '@features/subscribe-newsletter';

import { injectDemoMode } from '@shared/config/environment.config';
import { FEATURES } from '@shared/config/features.config';
import { ButtonComponent } from '@shared/ui/button';
import { IconComponent } from '@shared/ui/icon';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { LANDING_ANCHORS } from '../../../model/landing.content';
import { LANDING_LINKS } from '../../../model/landing.links';
import { TemplateLandingStore } from '../../../model/template-landing.store';

/** Финальный экран: пример страницы курса и обзор возможностей платформы. */
@Component({
    selector: 'app-landing-cta',
    standalone: true,
    imports: [
        RouterLink,
        TranslocoPipe,
        ButtonComponent,
        IconComponent,
        SubscribeNewsletterComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().cta;
        @let common = t().common;
        <section
            class="cta"
            [attr.id]="demoMode ? anchors.price : null"
            aria-labelledby="cta-title"
        >
            <div class="cta__container">
                <div class="cta__panel">
                    <h2
                        id="cta-title"
                        class="cta__title"
                    >
                        {{ tr.title }}
                    </h2>
                    <p class="cta__lead">{{ tr.lead }}</p>
                    @if (demoMode) {
                        <p class="cta__title">XX XXX ₽</p>
                    }
                    <div class="cta__actions">
                        @if (demoMode) {
                            @if (template?.courseRoute(); as route) {
                                <a
                                    app-button
                                    color="primary"
                                    variant="filled"
                                    size="xl"
                                    [routerLink]="route"
                                >
                                    <app-icon
                                        name="play-fill"
                                        size="s"
                                    />
                                    {{ common.startFree }}
                                </a>
                            } @else if (!template?.loading()) {
                                <p class="cta__note">
                                    {{ 'templateLanding.unavailable' | transloco }}
                                </p>
                            }
                        } @else {
                            <a
                                app-button
                                color="primary"
                                variant="filled"
                                size="xl"
                                [routerLink]="links.courseRoute"
                            >
                                <app-icon
                                    name="play-fill"
                                    size="s"
                                />
                                {{ common.startFree }}
                            </a>
                        }
                        <a
                            app-button
                            variant="outline"
                            size="xl"
                            [routerLink]="[]"
                            [fragment]="demoMode ? anchors.program : anchors.inside"
                        >
                            {{ common.viewProgram }}
                        </a>
                    </div>

                    <!-- Рассылка выключена на старте: FEATURES.newsletter -->
                    @if (features.newsletter) {
                        <div class="cta__subscribe">
                            <h3 class="cta__subscribe-title">
                                {{ 'newsletter.landing.title' | transloco }}
                            </h3>
                            <p class="cta__subscribe-lead">
                                {{ 'newsletter.landing.lead' | transloco }}
                            </p>
                            <app-subscribe-newsletter />
                        </div>
                    }
                </div>
            </div>
        </section>
    `,
    styleUrl: './landing-cta.component.scss',
})
export class LandingCtaComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly template = this.demoMode ? inject(TemplateLandingStore) : null;
    protected readonly t = inject(LandingI18n).t;
    protected readonly links = inject(LANDING_LINKS);
    protected readonly features = FEATURES;
    protected readonly anchors = LANDING_ANCHORS;
}
