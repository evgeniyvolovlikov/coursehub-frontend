import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { injectDemoMode } from '@shared/config/environment.config';
import { ContentPlaceholderComponent } from '@shared/ui/content-placeholder';
import { IconComponent } from '@shared/ui/icon';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { LANDING_ANCHORS, PORTFOLIO_STACK } from '../../../model/landing.content';
import { SectionHeadingComponent } from '../../section-heading/section-heading.component';

/**
 * Блок портфолио: пример проекта и информация об авторе курса.
 * Мокап браузера нарисован вёрсткой — замените на реальный скриншот
 * (<img> с width/height, чтобы не было CLS), когда будет готов.
 */
@Component({
    selector: 'app-landing-portfolio',
    standalone: true,
    imports: [IconComponent, SectionHeadingComponent, ContentPlaceholderComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './landing-portfolio.component.html',
    styleUrl: './landing-portfolio.component.scss',
})
export class LandingPortfolioComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly t = inject(LandingI18n).t;
    protected readonly anchors = LANDING_ANCHORS;
    protected readonly stack = PORTFOLIO_STACK;
}
