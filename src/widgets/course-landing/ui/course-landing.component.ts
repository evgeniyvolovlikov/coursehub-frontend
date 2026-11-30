import { ChangeDetectionStrategy, Component } from '@angular/core';

import { injectDemoMode } from '@shared/config/environment.config';

import { TemplateLandingStore } from '../model/template-landing.store';
import { LandingFloatingActionsComponent } from './landing-floating-actions/landing-floating-actions.component';
import { LandingAudienceComponent } from './sections/landing-audience/landing-audience.component';
import { LandingBenefitsComponent } from './sections/landing-benefits/landing-benefits.component';
import { LandingCtaComponent } from './sections/landing-cta/landing-cta.component';
import { LandingFaqComponent } from './sections/landing-faq/landing-faq.component';
import { LandingFooterComponent } from './sections/landing-footer/landing-footer.component';
import { LandingHeaderComponent } from './sections/landing-header/landing-header.component';
import { LandingHeroComponent } from './sections/landing-hero/landing-hero.component';
import { LandingInsideComponent } from './sections/landing-inside/landing-inside.component';
import { LandingPortfolioComponent } from './sections/landing-portfolio/landing-portfolio.component';
import { LandingProgramComponent } from './sections/landing-program/landing-program.component';

/** Лендинг платформы: сохраняет композицию, темы и адаптивные секции. */
@Component({
    selector: 'app-course-landing',
    standalone: true,
    imports: [
        LandingHeaderComponent,
        LandingHeroComponent,
        LandingBenefitsComponent,
        LandingProgramComponent,
        LandingPortfolioComponent,
        LandingInsideComponent,
        LandingAudienceComponent,
        LandingFaqComponent,
        LandingCtaComponent,
        LandingFooterComponent,
        LandingFloatingActionsComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [TemplateLandingStore],
    template: `
        <app-landing-header />
        <main>
            <app-landing-hero />
            @if (demoMode) {
                <app-landing-benefits />
            }
            <app-landing-inside />
            <app-landing-audience />
            @if (demoMode) {
                <app-landing-program />
                <app-landing-portfolio />
            }
            <app-landing-faq />
            <app-landing-cta />
        </main>
        @if (!demoMode) {
            <app-landing-footer />
        }
        <app-landing-floating-actions />
    `,
    styles: `
        :host {
            display: block;
            min-height: 100dvh;
            background: var(--bg-main);
            color: var(--text-primary);
        }
    `,
})
export class CourseLandingComponent {
    protected readonly demoMode = injectDemoMode();
}
