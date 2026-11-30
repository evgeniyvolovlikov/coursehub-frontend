import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { resetDemoStorage } from '@shared/api/demo/demo-reset';
import { DEMO_PROJECT_LINKS } from '@shared/config/demo-template.config';
import { injectDemoMode } from '@shared/config/environment.config';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';
import { LogoComponent } from '@shared/ui/logo';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { FOOTER_LINKS } from '../../../model/landing.content';

@Component({
    selector: 'app-landing-footer',
    standalone: true,
    imports: [RouterLink, LogoComponent, ButtonComponent, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().footer;
        <footer class="landing-footer">
            <div class="landing-footer__brand">
                <app-logo />
                @if (demoMode) {
                    <span>© {{ year }} CourseHub</span>
                } @else {
                    <span>© {{ year }} {{ tr.owner }}</span>
                }
            </div>
            <nav
                class="landing-footer__nav"
                [attr.aria-label]="tr.navLabel"
            >
                @if (demoMode) {
                    @for (link of projectLinks; track link.href) {
                        <a [href]="link.href">{{ link.label }}</a>
                    }
                    <button
                        app-button
                        type="button"
                        variant="clear"
                        size="s"
                        (click)="resetDemo()"
                    >
                        {{ 'auth.demo.reset' | transloco }}
                    </button>
                } @else {
                    @for (link of links; track link.id) {
                        @if (link.route; as route) {
                            <a [routerLink]="route">{{ tr.links[link.id] }}</a>
                        } @else {
                            <a [href]="link.href">{{ tr.links[link.id] }}</a>
                        }
                    }
                }
            </nav>
        </footer>
    `,
    styleUrl: './landing-footer.component.scss',
})
export class LandingFooterComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly projectLinks = DEMO_PROJECT_LINKS;
    private readonly document = inject(DOCUMENT);
    private readonly confirm = inject(ConfirmService);
    private readonly transloco = inject(TranslocoService);
    protected readonly t = inject(LandingI18n).t;
    protected readonly links = FOOTER_LINKS;
    protected readonly year = new Date().getFullYear();

    protected async resetDemo(): Promise<void> {
        if (!this.demoMode) return;
        const confirmed = await this.confirm.confirm({
            title: this.transloco.translate('auth.demo.reset'),
            message: this.transloco.translate('auth.demo.resetMessage'),
            confirmLabel: this.transloco.translate('auth.demo.reset'),
            tone: 'danger',
        });
        if (!confirmed) return;
        const view = this.document.defaultView;
        if (!view) return;
        try {
            resetDemoStorage(view.localStorage);
        } catch {
            // Storage may be disabled. Reload also resets in-memory state.
        }
        view.location.reload();
    }
}
