import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    effect,
    inject,
    input,
    signal,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import { CertificateApiService, isCourseCompleted } from '@entities/certificate';
import { CourseDataStore } from '@entities/course';
import { UserStore } from '@entities/user';

import { getErrorMessage } from '@shared/api/api-error';
import { Certificate } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { RouteBuilder } from '@shared/config/routes.config';
import { ButtonComponent } from '@shared/ui/button';
import { IconComponent } from '@shared/ui/icon';
import { ToastStore } from '@shared/ui/toast';

/**
 * Баннер «Курс пройден — получите сертификат» на странице курса.
 *  - гость и админ — ничего не видят (админ сертификат не получает);
 *  - прогресс берётся из CourseDataStore страницы: баннер появляется сразу, как только
 *    отмечен последний урок, без повторного запроса;
 *  - сертификат уже выдан — компактная плашка со ссылкой на него (и после того, как
 *    в курс добавили уроки: выданный документ не отзывается).
 * Право получить сертификат проверяет сервер: кнопка — лишь приглашение.
 */
@Component({
    selector: 'app-claim-certificate',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, TranslocoPipe, ButtonComponent, IconComponent],
    templateUrl: './claim-certificate.component.html',
    styleUrl: './claim-certificate.component.scss',
})
export class ClaimCertificateComponent {
    private readonly api = inject(CertificateApiService);
    private readonly dataStore = inject(CourseDataStore);
    private readonly userStore = inject(UserStore);
    private readonly toastStore = inject(ToastStore);
    private readonly transloco = inject(TranslocoService);
    private readonly destroyRef = inject(DestroyRef);

    readonly courseSlug = input.required<string>();

    private readonly stateRequest = createLatestRequest();
    private readonly stateLoaded = signal(false);
    protected readonly certificate = signal<Certificate | null>(null);
    protected readonly issuing = signal(false);

    protected readonly progress = this.dataStore.progressStats;

    private readonly canReceive = computed(
        () => this.userStore.isAuthenticated() && !this.userStore.isAdmin(),
    );

    protected readonly visible = computed(() => {
        if (!this.canReceive() || !this.stateLoaded()) return false;
        if (this.certificate()) return true;
        const { completedLessons, totalLessons } = this.progress();
        return isCourseCompleted(completedLessons, totalLessons);
    });

    protected readonly certificateLink = computed(() => {
        const certificate = this.certificate();
        return certificate ? RouteBuilder.CERTIFICATE(certificate.code) : null;
    });

    constructor() {
        effect(() => {
            const slug = this.courseSlug();
            const canReceive = this.canReceive();
            untracked(() => this.loadState(slug, canReceive));
        });
    }

    protected claim(): void {
        if (this.issuing()) return;
        this.issuing.set(true);
        this.api
            .issue(this.courseSlug())
            .pipe(
                finalize(() => this.issuing.set(false)),
                takeUntilDestroyed(this.destroyRef),
            )
            .subscribe({
                next: (certificate) => {
                    this.certificate.set(certificate);
                    this.toastStore.success(
                        this.transloco.translate('certificate.claim.toast.issued'),
                    );
                },
                error: (err: unknown) =>
                    this.toastStore.error(
                        getErrorMessage(
                            err,
                            this.transloco.translate('certificate.claim.toast.error'),
                        ),
                    ),
            });
    }

    private loadState(slug: string, canReceive: boolean): void {
        this.stateLoaded.set(false);
        this.certificate.set(null);
        if (!canReceive) {
            this.stateRequest.cancel();
            return;
        }
        this.stateRequest.run(this.api.myState(slug), {
            next: (state) => {
                this.certificate.set(state.certificate);
                this.stateLoaded.set(true);
            },
            // Баннер — необязательная часть страницы: без состояния просто не показываем
            error: () => this.stateLoaded.set(false),
        });
    }
}
