import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ButtonComponent } from '@shared/ui/button';
import { CardComponent } from '@shared/ui/card';
import { IconComponent } from '@shared/ui/icon';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { LANDING_LINKS } from '../../../model/landing.links';
import { SectionHeadingComponent } from '../../section-heading/section-heading.component';

/**
 * «Кому не подойдёт» — честный фильтр: снижает возвраты и повышает доверие.
 * Справа чек-лист готовности; CTA ведёт в первый урок — лучшая проверка уровня.
 */
@Component({
    selector: 'app-landing-not-for',
    standalone: true,
    imports: [RouterLink, ButtonComponent, CardComponent, IconComponent, SectionHeadingComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().notFor;
        <section
            class="not-for"
            aria-labelledby="not-for-title"
        >
            <div class="not-for__container">
                <div>
                    <app-section-heading
                        headingId="not-for-title"
                        [heading]="tr.heading"
                        [lead]="tr.lead"
                    />
                    <ul class="not-for__list">
                        @for (item of tr.items; track $index) {
                            <li>
                                <app-icon
                                    class="not-for__x"
                                    name="xmark"
                                    size="s"
                                />
                                <span>
                                    <b>{{ item.title }}</b>
                                    {{ ' ' }}
                                    <span class="not-for__note">{{ item.note }}</span>
                                </span>
                            </li>
                        }
                    </ul>
                </div>

                <app-card>
                    <aside aria-labelledby="ready-title">
                        <h3
                            id="ready-title"
                            class="not-for__ready-title"
                        >
                            {{ tr.checklistTitle }}
                        </h3>
                        <ul class="not-for__checks">
                            @for (item of tr.checklist; track $index) {
                                <li>
                                    <app-icon
                                        class="not-for__check"
                                        name="check"
                                        size="s"
                                    />
                                    <span>{{ item }}</span>
                                </li>
                            }
                        </ul>
                        <div class="not-for__cta">
                            <p>{{ tr.ctaText }}</p>
                            <a
                                app-button
                                variant="outline"
                                size="l"
                                [fullWidth]="true"
                                [routerLink]="links.courseRoute"
                            >
                                <app-icon
                                    name="circle-play"
                                    size="s"
                                />
                                {{ tr.ctaButton }}
                            </a>
                        </div>
                    </aside>
                </app-card>
            </div>
        </section>
    `,
    styleUrl: './landing-not-for.component.scss',
})
export class LandingNotForComponent {
    protected readonly t = inject(LandingI18n).t;
    protected readonly links = inject(LANDING_LINKS);
}
