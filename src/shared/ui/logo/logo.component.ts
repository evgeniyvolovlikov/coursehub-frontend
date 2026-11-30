import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { DemoSiteContentStore } from '../../config/demo-site-content.store';
import { injectDemoMode } from '../../config/environment.config';
import { LanguageStore } from '../../i18n/language.store';

@Component({
    selector: 'app-logo',
    standalone: true,
    imports: [RouterLink, TranslocoPipe],
    templateUrl: './logo.component.html',
    styleUrl: './logo.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogoComponent {
    protected readonly demoMode = injectDemoMode();
    private readonly content = inject(DemoSiteContentStore);
    private readonly language = this.demoMode ? inject(LanguageStore) : null;
    protected readonly brand = computed(() =>
        this.language ? this.content.copy(this.language.lang()).brand : '',
    );
}
