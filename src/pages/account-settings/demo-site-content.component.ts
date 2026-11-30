import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { UserStore } from '@entities/user';

import { DemoSiteContentStore, EMPTY_DEMO_SITE_COPY } from '@shared/config/demo-site-content.store';
import { injectDemoMode } from '@shared/config/environment.config';
import { LanguageStore, injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { CardComponent } from '@shared/ui/card';
import { InputComponent } from '@shared/ui/input';
import { TextareaComponent } from '@shared/ui/textarea';
import { ToastStore } from '@shared/ui/toast';

@Component({
    selector: 'app-demo-site-content',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        RouterLink,
        TranslocoPipe,
        ButtonComponent,
        CardComponent,
        InputComponent,
        TextareaComponent,
    ],
    templateUrl: './demo-site-content.component.html',
    styleUrl: './demo-site-content.component.scss',
})
export class DemoSiteContentComponent {
    private readonly fb = inject(NonNullableFormBuilder);
    private readonly store = inject(DemoSiteContentStore);
    private readonly user = inject(UserStore);
    private readonly demoMode = injectDemoMode();
    private readonly translate = injectTranslate();
    private readonly toast = inject(ToastStore);
    private readonly lang = inject(LanguageStore).lang;

    protected readonly form = this.fb.group({
        brand: ['', Validators.maxLength(60)],
        title: ['', Validators.maxLength(120)],
        subtitle: ['', Validators.maxLength(500)],
        author: ['', Validators.maxLength(100)],
        biography: ['', Validators.maxLength(1000)],
        primaryCta: ['', Validators.maxLength(80)],
        faqQuestion: ['', Validators.maxLength(200)],
        faqAnswer: ['', Validators.maxLength(1000)],
    });

    constructor() {
        effect(() => {
            const lang = this.lang();
            untracked(() => this.form.reset(this.store.copy(lang)));
        });
    }

    protected save(): void {
        if (!this.demoMode || !this.user.isAdmin() || this.form.invalid) return;
        if (!this.store.save(this.lang(), this.form.getRawValue())) {
            this.toast.error(this.translate('templateSettings.saveError'));
            return;
        }
        this.form.reset(this.store.copy(this.lang()));
        this.toast.success(this.translate('templateSettings.saved'));
    }

    protected reset(): void {
        if (!this.demoMode || !this.user.isAdmin()) return;
        this.form.reset(EMPTY_DEMO_SITE_COPY);
        this.save();
    }
}
