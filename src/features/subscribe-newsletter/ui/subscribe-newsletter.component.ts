import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { NewsletterApiService } from '@entities/newsletter';

import { isApiError } from '@shared/api/api-error';
import { NEWSLETTER_LIMITS, type NewsletterLocale } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import {
    DEMO_NEWSLETTER_EMAIL,
    DEMO_NEWSLETTER_ID,
    DEMO_NEWSLETTER_TOKEN,
} from '@shared/config/demo-feature.config';
import { injectDemoMode } from '@shared/config/environment.config';
import { LanguageStore } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { CheckboxComponent } from '@shared/ui/checkbox';
import { IconComponent } from '@shared/ui/icon';
import { InputComponent } from '@shared/ui/input';

type FormState = 'idle' | 'sent';

const HTTP_BAD_REQUEST = 400;
const HTTP_TOO_MANY = 429;

let nextFormId = 0;

/**
 * Подписка на рассылку: email + согласие. После отправки — «проверьте почту»:
 * подписка заработает только после перехода по ссылке из письма (double opt-in).
 * Сервер отвечает одинаково и для уже подписанного адреса — форма тоже.
 */
@Component({
    selector: 'app-subscribe-newsletter',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        RouterLink,
        TranslocoPipe,
        ButtonComponent,
        CheckboxComponent,
        IconComponent,
        InputComponent,
    ],
    templateUrl: './subscribe-newsletter.component.html',
    styleUrl: './subscribe-newsletter.component.scss',
})
export class SubscribeNewsletterComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly demoToken = DEMO_NEWSLETTER_TOKEN;
    protected readonly demoId = DEMO_NEWSLETTER_ID;
    private readonly api = inject(NewsletterApiService);
    private readonly transloco = inject(TranslocoService);
    private readonly lang = inject(LanguageStore).lang;
    private readonly request = createLatestRequest();

    /** id поля для внешней подписи <label for> (форм на странице может быть несколько) */
    protected readonly emailId = `subscribe-email-${nextFormId++}`;

    protected readonly form = new FormGroup({
        email: new FormControl(this.demoMode ? DEMO_NEWSLETTER_EMAIL : '', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.email,
                Validators.maxLength(NEWSLETTER_LIMITS.EMAIL_MAX_LENGTH),
            ],
        }),
        consent: new FormControl(false, {
            nonNullable: true,
            validators: [Validators.requiredTrue],
        }),
    });

    protected readonly state = signal<FormState>('idle');
    protected readonly sentTo = signal('');
    protected readonly error = signal<string | null>(null);
    protected readonly submitted = signal(false);
    protected readonly loading = this.request.loading;

    protected emailError(): string {
        const control = this.form.controls.email;
        if (!control.invalid || !(control.touched || this.submitted())) return '';
        return this.transloco.translate(
            control.hasError('required')
                ? 'newsletter.form.emailRequired'
                : 'newsletter.form.emailInvalid',
        );
    }

    protected consentMissing(): boolean {
        return this.submitted() && this.form.controls.consent.invalid;
    }

    protected submit(): void {
        this.submitted.set(true);
        this.error.set(null);
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }
        const email = this.demoMode ? DEMO_NEWSLETTER_EMAIL : this.form.controls.email.value.trim();
        this.request.run(
            this.api.subscribe({
                email,
                locale: this.lang() as NewsletterLocale,
                consent: true,
            }),
            {
                next: () => {
                    this.sentTo.set(email);
                    this.state.set('sent');
                },
                error: (err: unknown) => this.error.set(this.errorText(err)),
            },
        );
    }

    protected reset(): void {
        this.state.set('idle');
        this.submitted.set(false);
        this.form.reset({ email: this.demoMode ? DEMO_NEWSLETTER_EMAIL : '', consent: false });
    }

    private errorText(err: unknown): string {
        const status = isApiError(err) ? err.statusCode : 0;
        const key =
            status === HTTP_TOO_MANY
                ? 'newsletter.form.tooMany'
                : status === HTTP_BAD_REQUEST
                  ? 'newsletter.form.emailInvalid'
                  : 'newsletter.form.failed';
        return this.transloco.translate(key);
    }
}
