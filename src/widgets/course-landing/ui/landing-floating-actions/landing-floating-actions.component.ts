import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ThemeToggleComponent } from '@features/switch-theme';

import { ScrollTopButtonComponent } from '@shared/ui/scroll-top-button';

import { LandingI18n } from '../../model/i18n/landing-i18n';
import { LANDING_ANCHORS } from '../../model/landing.content';

/**
 * Фиксированные кнопки в правом нижнем углу: «Наверх» и переключатель темы.
 * Тема — внизу и видна всегда; «Наверх» над ней и появляется после первого экрана.
 * Место под «Наверх» зарезервировано, поэтому кнопка темы не прыгает при появлении.
 */
@Component({
    selector: 'app-landing-floating-actions',
    standalone: true,
    imports: [ScrollTopButtonComponent, ThemeToggleComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().floating;
        <div
            class="floating-actions"
            role="group"
            [attr.aria-label]="tr.groupLabel"
        >
            <app-scroll-top-button
                [label]="tr.scrollTop"
                [focusTargetId]="anchors.top"
            />
            <app-theme-toggle />
        </div>
    `,
    styleUrl: './landing-floating-actions.component.scss',
})
export class LandingFloatingActionsComponent {
    protected readonly t = inject(LandingI18n).t;
    protected readonly anchors = LANDING_ANCHORS;
}
