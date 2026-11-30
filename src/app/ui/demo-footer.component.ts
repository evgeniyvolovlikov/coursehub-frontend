import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { resetDemoStorage } from '@shared/api/demo/demo-reset';
import { DemoScenarioService } from '@shared/api/demo/demo-scenario.service';
import { DEMO_PROJECT_LINKS } from '@shared/config/demo-template.config';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';
import { ToastStore } from '@shared/ui/toast';

@Component({
    selector: 'app-demo-footer',
    standalone: true,
    imports: [ButtonComponent, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <footer class="demo-footer">
            <p>CourseHub · {{ 'auth.demo.disclaimer' | transloco }}</p>
            <nav [attr.aria-label]="'auth.demo.projectLinks' | transloco">
                @for (link of projectLinks; track link.href) {
                    <a [href]="link.href">{{ link.label }}</a>
                }
                @if (sample) {
                    <button
                        app-button
                        type="button"
                        variant="clear"
                        size="s"
                        (click)="back()"
                    >
                        {{ 'demoScenario.back' | transloco }}
                    </button>
                }
                <button
                    app-button
                    type="button"
                    variant="clear"
                    size="s"
                    (click)="reset()"
                >
                    {{ 'auth.demo.reset' | transloco }}
                </button>
            </nav>
        </footer>
    `,
    styles: `
        .demo-footer {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: var(--unit-4);
            padding: var(--unit-4) var(--unit-6);
            border-top: 1px solid var(--border-light);
            color: var(--text-secondary);
            font-size: var(--font-size-sm);

            nav {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: var(--unit-4);
            }

            a {
                color: var(--text-primary);
            }
        }
    `,
})
export class DemoFooterComponent {
    protected readonly projectLinks = DEMO_PROJECT_LINKS;
    private readonly document = inject(DOCUMENT);
    private readonly confirm = inject(ConfirmService);
    private readonly transloco = inject(TranslocoService);

    private readonly scenarioService = inject(DemoScenarioService);
    private readonly toast = inject(ToastStore);
    protected readonly sample = this.scenarioService.scenario === 'sample';

    protected async back(): Promise<void> {
        const confirmed = await this.confirm.confirm({
            title: this.transloco.translate('demoScenario.back'),
            message: this.transloco.translate('demoScenario.switchMessage'),
            confirmLabel: this.transloco.translate('demoScenario.back'),
        });
        if (confirmed && !this.scenarioService.select('template')) {
            this.toast.error(this.transloco.translate('demoScenario.error'));
        }
    }

    protected async reset(): Promise<void> {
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
            // При недоступном localStorage перезагрузка очищает состояние в памяти.
        }
        view.location.assign('/');
    }
}
