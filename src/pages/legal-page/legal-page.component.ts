import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { LEGAL_DOC_IDS, type LegalDocId } from '@shared/config/legal.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { CookieConsentStore } from '@shared/lib/consent';
import { SeoService } from '@shared/lib/seo';
import { ButtonComponent } from '@shared/ui/button';
import { RichTextComponent } from '@shared/ui/rich-text';

import { legalDocument } from './model/legal-documents';

/**
 * Юридический документ: политика ПДн, согласие, соглашение, cookie. Тексты — в
 * model/legal-documents.ts (единый источник и для сайта, и для проверки юристом).
 * Пререндер при сборке: документ доступен поисковикам и без JavaScript.
 * На странице cookie — «Изменить выбор»: уведомление о cookie показывается снова.
 */
@Component({
    selector: 'app-legal-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, TranslocoPipe, RichTextComponent, ButtonComponent],
    template: `
        @let page = document();
        <article
            class="legal-page"
            aria-labelledby="legal-title"
        >
            <nav
                class="legal-page__nav"
                [attr.aria-label]="'legal.nav' | transloco"
            >
                @for (item of nav; track item) {
                    <a
                        class="legal-page__nav-link"
                        [class.legal-page__nav-link--active]="item === doc()"
                        [routerLink]="link(item)"
                        [attr.aria-current]="item === doc() ? 'page' : null"
                    >
                        {{ 'routes.legal.' + item | transloco }}
                    </a>
                }
            </nav>

            <h1
                id="legal-title"
                class="legal-page__title"
            >
                {{ page.title }}
            </h1>
            <app-rich-text
                class="legal-page__body"
                [content]="page.markdown"
            />

            @if (doc() === 'cookies') {
                <section class="legal-page__choice">
                    <p>
                        {{ 'cookies.page.current' | transloco }}
                        <strong>{{ choiceLabel() | transloco }}</strong>
                    </p>
                    <button
                        app-button
                        type="button"
                        variant="outline"
                        (click)="consent.reset()"
                    >
                        {{ 'cookies.page.change' | transloco }}
                    </button>
                </section>
            }
        </article>
    `,
    styleUrl: './legal-page.component.scss',
})
export class LegalPageComponent {
    private readonly seo = inject(SeoService);
    protected readonly consent = inject(CookieConsentStore);

    /** Из data маршрута (withComponentInputBinding): privacy | consent | terms | cookies */
    readonly doc = input.required<LegalDocId>();

    protected readonly nav = LEGAL_DOC_IDS;
    protected readonly document = computed(() => legalDocument(this.doc()));
    protected readonly choiceLabel = computed(() => {
        const choice = this.consent.choice();
        return choice === 'all'
            ? 'cookies.page.choice.all'
            : choice === 'necessary'
              ? 'cookies.page.choice.necessary'
              : 'cookies.page.choice.none';
    });

    constructor() {
        effect(() => {
            const page = this.document();
            this.seo.setPage({
                title: `${page.title} — NgAlg`,
                description: page.description,
                path: RouteBuilder.LEGAL(this.doc()),
            });
        });
    }

    protected link(doc: LegalDocId): string {
        return RouteBuilder.LEGAL(doc);
    }
}
