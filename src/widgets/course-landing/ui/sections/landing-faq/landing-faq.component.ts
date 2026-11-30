import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { AccordionComponent } from '@shared/ui/accordion';
import { IconComponent } from '@shared/ui/icon';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { LANDING_ANCHORS } from '../../../model/landing.content';
import { SectionHeadingComponent } from '../../section-heading/section-heading.component';

/**
 * FAQ на app-accordion. Порядок — по частоте возражений:
 * сложность → требования → «зачем» → самопроверка → время → доступ → деньги.
 * Открыт один вопрос за раз; первый раскрыт сразу.
 */
@Component({
    selector: 'app-landing-faq',
    standalone: true,
    imports: [AccordionComponent, IconComponent, SectionHeadingComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().faq;
        <section
            class="faq"
            [id]="anchors.faq"
            aria-labelledby="faq-title"
        >
            <div class="faq__container">
                <app-section-heading
                    headingId="faq-title"
                    [heading]="tr.heading"
                    [lead]="tr.lead"
                />

                <ul class="faq__list">
                    @for (item of tr.items; track $index; let i = $index) {
                        @let isOpen = openIndex() === i;
                        <li class="faq__item">
                            <app-accordion
                                [isOpen]="isOpen"
                                (isOpenChange)="openIndex.set($event ? i : null)"
                            >
                                <span
                                    class="faq__question"
                                    accordion-title
                                >
                                    {{ item.question }}
                                    <app-icon
                                        class="faq__chevron"
                                        [class.is-rotated]="isOpen"
                                        name="chevron-down"
                                        size="s"
                                    />
                                </span>
                                <p class="faq__answer">{{ item.answer }}</p>
                            </app-accordion>
                        </li>
                    }
                </ul>
            </div>
        </section>
    `,
    styleUrl: './landing-faq.component.scss',
})
export class LandingFaqComponent {
    protected readonly t = inject(LandingI18n).t;
    protected readonly anchors = LANDING_ANCHORS;
    protected readonly openIndex = signal<number | null>(0);
}
