import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import {
    CertificateApiService,
    CertificateCardComponent,
    MyCertificatesStore,
    certificateFileName,
    downloadBlob,
    formatCertificateDate,
    linkedInAddToProfileUrl,
    printSvg,
    svgToPngBlob,
} from '@entities/certificate';
import { UserStore } from '@entities/user';

import { isApiError } from '@shared/api/api-error';
import { ApiPaths } from '@shared/api/api.paths';
import { Certificate } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectDemoMode } from '@shared/config/environment.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { LanguageStore } from '@shared/i18n';
import { AnalyticsService } from '@shared/lib/analytics';
import { SeoService } from '@shared/lib/seo';
import { ButtonComponent } from '@shared/ui/button';
import { IconComponent } from '@shared/ui/icon';
import { LoaderComponent } from '@shared/ui/loader';
import { ToastStore } from '@shared/ui/toast';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';

const HTTP_NOT_FOUND = 404;

/**
 * Публичная страница сертификата /certificates/:code — она же проверка подлинности:
 * сертификат загружается с сервера по коду, подделать его, отредактировав картинку,
 * нельзя. Скачать PNG и распечатать (PDF) может любой; «Добавить в LinkedIn» —
 * только владелец (код есть среди «моих сертификатов»).
 */
@Component({
    selector: 'app-certificate-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterLink,
        TranslocoPipe,
        CertificateCardComponent,
        ButtonComponent,
        IconComponent,
        LoaderComponent,
    ],
    templateUrl: './certificate-page.component.html',
    styleUrl: './certificate-page.component.scss',
    providers: [MyCertificatesStore],
})
export class CertificatePageComponent {
    private readonly api = inject(CertificateApiService);
    private readonly mine = inject(MyCertificatesStore);
    private readonly userStore = inject(UserStore);
    private readonly languageStore = inject(LanguageStore);
    private readonly toastStore = inject(ToastStore);
    private readonly transloco = inject(TranslocoService);
    private readonly seo = inject(SeoService);
    private readonly analytics = inject(AnalyticsService);

    /** Параметр маршрута (withComponentInputBinding) */
    readonly code = input.required<string>();

    private readonly request = createLatestRequest();
    private readonly card = viewChild(CertificateCardComponent);

    protected readonly demoMode = injectDemoMode();
    protected readonly certificate = signal<Certificate | null>(null);
    protected readonly state = signal<LoadState>('loading');
    protected readonly exporting = signal(false);

    protected readonly verifyUrl = computed(() => {
        const certificate = this.certificate();
        return certificate
            ? this.seo.absoluteUrl(RouteBuilder.CERTIFICATE(certificate.code))
            : null;
    });

    protected readonly issuedAt = computed(() => {
        const certificate = this.certificate();
        return certificate
            ? formatCertificateDate(certificate.issuedAt, this.languageStore.lang())
            : '';
    });

    protected readonly courseLink = computed(() => {
        const certificate = this.certificate();
        return certificate ? RouteBuilder.COURSE_DETAILS(certificate.courseSlug) : null;
    });

    protected readonly isOwner = computed(() => {
        const certificate = this.certificate();
        return certificate !== null && this.mine.codes().has(certificate.code);
    });

    protected readonly linkedInUrl = computed(() => {
        const certificate = this.certificate();
        const url = this.verifyUrl();
        return !this.demoMode && certificate && url && this.isOwner()
            ? linkedInAddToProfileUrl(certificate, url)
            : null;
    });

    constructor() {
        effect(() => {
            const code = this.code();
            untracked(() => this.load(code));
        });

        // «Мой ли это сертификат» — только для вошедших; выход из аккаунта прячет LinkedIn
        effect(() => {
            const authenticated = this.userStore.isAuthenticated();
            untracked(() => (authenticated ? this.mine.load() : this.mine.reset()));
        });

        // Превью ссылки в соцсетях — картинка сертификата; в поиск личная страница не идёт
        effect(() => {
            const certificate = this.certificate();
            if (!certificate) return;
            untracked(() =>
                this.seo.setPage({
                    title: this.transloco.translate('certificate.page.documentTitle', {
                        name: certificate.recipientName,
                    }),
                    description: this.transloco.translate('certificate.page.seoDescription', {
                        name: certificate.recipientName,
                        course: certificate.courseTitle,
                        code: certificate.code,
                    }),
                    path: RouteBuilder.CERTIFICATE(certificate.code),
                    image: ApiPaths.OG.CERTIFICATE(certificate.code),
                    type: 'profile',
                    noindex: true,
                }),
            );
        });
    }

    protected async downloadPng(): Promise<void> {
        const card = this.card();
        const certificate = this.certificate();
        if (!card || !certificate || this.exporting()) return;
        this.exporting.set(true);
        try {
            const blob = await svgToPngBlob(card.element());
            downloadBlob(blob, certificateFileName(certificate, 'png'));
            this.analytics.track('CERTIFICATE_DOWNLOAD');
        } catch {
            this.toastStore.error(this.transloco.translate('certificate.page.toast.exportError'));
        } finally {
            this.exporting.set(false);
        }
    }

    protected print(): void {
        const card = this.card();
        const certificate = this.certificate();
        if (!card || !certificate) return;
        printSvg(card.element(), certificateFileName(certificate, 'pdf').replace(/\.pdf$/, ''));
        this.analytics.track('CERTIFICATE_DOWNLOAD');
    }

    protected async copyLink(): Promise<void> {
        const url = this.verifyUrl();
        if (!url) return;
        try {
            await navigator.clipboard.writeText(url);
            this.analytics.track('SHARE');
            this.toastStore.success(this.transloco.translate('certificate.page.toast.copied'));
        } catch {
            this.toastStore.error(this.transloco.translate('certificate.page.toast.copyError'));
        }
    }

    protected onLinkedInClick(): void {
        this.analytics.track('SHARE');
    }

    protected retry(): void {
        this.load(this.code());
    }

    private load(code: string): void {
        this.state.set('loading');
        this.certificate.set(null);
        this.request.run(this.api.byCode(code), {
            next: (certificate) => {
                this.certificate.set(certificate);
                this.state.set('ready');
            },
            error: (err: unknown) =>
                this.state.set(
                    isApiError(err) && err.statusCode === HTTP_NOT_FOUND ? 'not-found' : 'error',
                ),
        });
    }
}
