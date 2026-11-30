import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { Certificate } from '@shared/api/contracts';
import { RouteBuilder } from '@shared/config/routes.config';
import { LanguageStore } from '@shared/i18n';
import { CardComponent } from '@shared/ui/card';
import { IconComponent } from '@shared/ui/icon';

import { formatCertificateDate } from '../../model/certificate-format';

interface CertificateRow {
    certificate: Certificate;
    link: string;
    issuedAt: string;
}

/**
 * Карточка «Мои сертификаты» для личного кабинета. Dumb: список, загрузка и ошибка
 * приходят снаружи; пустой список — подсказка, как получить сертификат.
 */
@Component({
    selector: 'app-certificate-list',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, TranslocoPipe, CardComponent, IconComponent],
    template: `
        <app-card>
            <div class="certificate-list__header">
                <app-icon name="graduation-cap" />
                <h3 class="certificate-list__title">{{ 'certificate.list.title' | transloco }}</h3>
            </div>

            @if (rows(); as items) {
                @if (items.length > 0) {
                    <ul class="certificate-list__items">
                        @for (row of items; track row.certificate.code) {
                            <li class="certificate-list__item">
                                <a
                                    class="certificate-list__link"
                                    [routerLink]="row.link"
                                >
                                    <span class="certificate-list__course">{{
                                        row.certificate.courseTitle
                                    }}</span>
                                    <span class="certificate-list__meta">
                                        <time [attr.datetime]="row.certificate.issuedAt">{{
                                            row.issuedAt
                                        }}</time>
                                        · <code>{{ row.certificate.code }}</code>
                                    </span>
                                </a>
                                <app-icon
                                    name="arrow-right"
                                    size="s"
                                    aria-hidden="true"
                                />
                            </li>
                        }
                    </ul>
                } @else {
                    <p class="certificate-list__state">
                        {{ 'certificate.list.empty' | transloco }}
                    </p>
                }
            } @else if (error(); as message) {
                <p
                    class="certificate-list__state"
                    role="alert"
                >
                    {{ message }}
                </p>
            } @else if (loading()) {
                <p class="certificate-list__state">{{ 'certificate.list.loading' | transloco }}</p>
            }
        </app-card>
    `,
    styleUrl: './certificate-list.component.scss',
})
export class CertificateListComponent {
    private readonly languageStore = inject(LanguageStore);

    /** null — ещё не загружены */
    readonly certificates = input<Certificate[] | null>(null);
    readonly loading = input(false);
    readonly error = input<string | null>(null);

    protected readonly rows = computed<CertificateRow[] | null>(() => {
        const items = this.certificates();
        const lang = this.languageStore.lang();
        return items
            ? items.map((certificate) => ({
                  certificate,
                  link: RouteBuilder.CERTIFICATE(certificate.code),
                  issuedAt: formatCertificateDate(certificate.issuedAt, lang),
              }))
            : null;
    });
}
