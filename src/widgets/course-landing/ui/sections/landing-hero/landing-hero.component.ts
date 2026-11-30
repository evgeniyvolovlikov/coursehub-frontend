import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { DemoScenarioService } from '@shared/api/demo/demo-scenario.service';
import { injectDemoMode } from '@shared/config/environment.config';
import { injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { ContentPlaceholderComponent } from '@shared/ui/content-placeholder';
import { IconComponent } from '@shared/ui/icon';
import { ToastStore } from '@shared/ui/toast';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { LANDING_ANCHORS } from '../../../model/landing.content';
import { LANDING_LINKS } from '../../../model/landing.links';
import { TemplateLandingStore } from '../../../model/template-landing.store';
import { HeroSignalGraphComponent } from './hero-signal-graph/hero-signal-graph.component';

/** Главный экран платформы с существующей CSS-анимацией. */
@Component({
    selector: 'app-landing-hero',
    standalone: true,
    imports: [
        RouterLink,
        ButtonComponent,
        IconComponent,
        HeroSignalGraphComponent,
        ContentPlaceholderComponent,
        TranslocoPipe,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './landing-hero.component.html',
    styleUrl: './landing-hero.component.scss',
})
export class LandingHeroComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly template = this.demoMode ? inject(TemplateLandingStore) : null;
    protected readonly t = inject(LandingI18n).t;
    protected readonly links = inject(LANDING_LINKS);
    protected readonly anchors = LANDING_ANCHORS;
    private readonly scenarioService = this.demoMode ? inject(DemoScenarioService) : null;
    private readonly toast = inject(ToastStore);
    private readonly translate = injectTranslate();
    protected readonly sample = this.scenarioService?.scenario === 'sample';

    protected openSample(): void {
        if (!this.scenarioService?.select(this.sample ? 'template' : 'sample')) {
            this.toast.error(this.translate('demoScenario.error'));
        }
    }
}
