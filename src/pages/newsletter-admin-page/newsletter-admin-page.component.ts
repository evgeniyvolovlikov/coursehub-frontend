import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    effect,
    inject,
    signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import {
    CAMPAIGN_STATUS_LABEL_KEY,
    NewsletterApiService,
    campaignProgress,
    formatCampaignDate,
    hasSendingCampaign,
} from '@entities/newsletter';

import { getErrorMessage } from '@shared/api/api-error';
import {
    type CampaignDraftDto,
    NEWSLETTER_LIMITS,
    type NewsletterCampaign,
    type NewsletterSummary,
} from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectDemoMode } from '@shared/config/environment.config';
import { LanguageStore, injectTranslate } from '@shared/i18n';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';
import { InputComponent } from '@shared/ui/input';
import { ProgressBarComponent } from '@shared/ui/progress-bar';
import { TextareaComponent } from '@shared/ui/textarea';
import { ToastStore } from '@shared/ui/toast';

/** Пока выпуск отправляется — сводка обновляется сама */
const POLL_INTERVAL_MS = 5_000;

type Busy = 'test' | 'send' | null;

/**
 * Рассылка (админ): подписчики, новый выпуск (тест себе → отправка всем) и история
 * выпусков с прогрессом. Письма уходят в фоне на сервере — страницу можно закрыть.
 */
@Component({
    selector: 'app-newsletter-admin-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        ButtonComponent,
        InputComponent,
        TextareaComponent,
        ProgressBarComponent,
        TranslocoPipe,
    ],
    templateUrl: './newsletter-admin-page.component.html',
    styleUrl: './newsletter-admin-page.component.scss',
})
export class NewsletterAdminPageComponent {
    private readonly language = inject(LanguageStore);
    private readonly translate = injectTranslate();
    private readonly api = inject(NewsletterApiService);
    private readonly confirmService = inject(ConfirmService);
    private readonly toast = inject(ToastStore);
    private readonly request = createLatestRequest();

    protected readonly demoMode = injectDemoMode();
    protected readonly limits = NEWSLETTER_LIMITS;
    protected readonly statusLabelKey = CAMPAIGN_STATUS_LABEL_KEY;
    protected readonly progress = campaignProgress;

    protected readonly summary = signal<NewsletterSummary | null>(null);
    protected readonly error = signal<string | null>(null);
    protected readonly busy = signal<Busy>(null);
    protected readonly resuming = signal<string | null>(null);
    protected readonly loading = this.request.loading;

    protected readonly form = new FormGroup({
        subject: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.maxLength(NEWSLETTER_LIMITS.SUBJECT_MAX_LENGTH),
            ],
        }),
        body: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.maxLength(NEWSLETTER_LIMITS.BODY_MAX_LENGTH),
            ],
        }),
    });

    protected readonly confirmed = computed(() => this.summary()?.subscribers.confirmed ?? 0);
    private readonly sending = computed(() => hasSendingCampaign(this.summary()?.campaigns ?? []));

    constructor() {
        this.load();

        // Опрос — только пока есть выпуск в статусе SENDING
        const destroyRef = inject(DestroyRef);
        let timer: ReturnType<typeof setInterval> | null = null;
        const stop = (): void => {
            if (timer !== null) clearInterval(timer);
            timer = null;
        };
        effect(() => {
            if (this.sending()) {
                timer ??= setInterval(() => this.load(), POLL_INTERVAL_MS);
            } else {
                stop();
            }
        });
        destroyRef.onDestroy(stop);
    }

    protected retry(): void {
        this.load();
    }

    protected sendTest(): void {
        const draft = this.draft();
        if (!draft) return;
        this.busy.set('test');
        this.api.sendTest(draft).subscribe({
            next: () => {
                this.busy.set(null);
                this.toast.success(
                    this.translate(
                        this.demoMode ? 'demoFeatures.testSent' : 'newsletterAdmin.toast.testSent',
                    ),
                );
            },
            error: (err: unknown) => {
                this.busy.set(null);
                this.toast.error(
                    getErrorMessage(err, this.translate('newsletterAdmin.toast.testError')),
                );
            },
        });
    }

    protected async sendAll(): Promise<void> {
        const draft = this.draft();
        if (!draft) return;
        const recipients = this.confirmed();
        const ok = await this.confirmService.confirm({
            title: this.translate('newsletterAdmin.confirm.title'),
            message: this.translate('newsletterAdmin.confirm.message', {
                subject: draft.subject,
                count: recipients,
            }),
            confirmLabel: this.translate('newsletterAdmin.confirm.ok'),
        });
        if (!ok) return;
        this.busy.set('send');
        this.api.start(draft).subscribe({
            next: () => {
                this.busy.set(null);
                this.form.reset();
                this.toast.success(
                    this.translate(
                        this.demoMode
                            ? 'demoFeatures.campaignSent'
                            : 'newsletterAdmin.toast.started',
                    ),
                );
                this.load();
            },
            error: (err: unknown) => {
                this.busy.set(null);
                this.toast.error(
                    getErrorMessage(err, this.translate('newsletterAdmin.toast.startError')),
                );
            },
        });
    }

    protected resume(campaign: NewsletterCampaign): void {
        this.resuming.set(campaign.id);
        this.api.resume(campaign.id).subscribe({
            next: () => {
                this.resuming.set(null);
                this.toast.success(this.translate('newsletterAdmin.toast.resumed'));
                this.load();
            },
            error: (err: unknown) => {
                this.resuming.set(null);
                this.toast.error(
                    getErrorMessage(err, this.translate('newsletterAdmin.toast.resumeError')),
                );
            },
        });
    }

    private draft(): CampaignDraftDto | null {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return null;
        }
        const { subject, body } = this.form.getRawValue();
        return { subject: subject.trim(), body: body.trim() };
    }

    private load(): void {
        this.error.set(null);
        this.request.run(this.api.summary(), {
            next: (summary) => this.summary.set(summary),
            error: (err: unknown) =>
                this.error.set(getErrorMessage(err, this.translate('newsletterAdmin.loadError'))),
        });
    }

    protected formatDate(iso: string): string {
        return formatCampaignDate(iso, this.language.lang());
    }
}
