import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { IconComponent } from '@shared/ui/icon';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { COURSE_CONTENTS, LANDING_ANCHORS, LESSON_FLOW } from '../../../model/landing.content';
import { SectionHeadingComponent } from '../../section-heading/section-heading.component';

/**
 * «Что внутри видеокурса»: что именно получает человек
 * и цикл урока «смотрю → повторяю → решаю → сверяю» — как учиться без преподавателя.
 */
@Component({
    selector: 'app-landing-inside',
    standalone: true,
    imports: [IconComponent, SectionHeadingComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().inside;
        <section
            class="inside"
            [id]="anchors.inside"
            aria-labelledby="inside-title"
        >
            <div class="inside__container">
                <app-section-heading
                    headingId="inside-title"
                    [heading]="tr.heading"
                    [lead]="tr.lead"
                />

                <ul class="inside__contents">
                    @for (slot of contents; track slot.id) {
                        @let item = tr.contents[slot.id];
                        <li class="inside__item">
                            <app-icon
                                class="inside__item-icon"
                                [name]="slot.icon"
                                size="l"
                            />
                            <span class="inside__item-title">{{ item.title }}</span>
                            <span class="inside__item-text">{{ item.text }}</span>
                        </li>
                    }
                </ul>

                <h3 class="inside__flow-title">{{ tr.flowTitle }}</h3>
                <ol class="inside__flow">
                    @for (step of flow; track step.id) {
                        @let item = tr.flow[step.id];
                        <li class="inside__step">
                            <span class="inside__step-icon">
                                <app-icon
                                    [name]="step.icon"
                                    size="m"
                                />
                            </span>
                            <span class="inside__step-num">{{ step.num }}</span>
                            <h4 class="inside__step-title">{{ item.title }}</h4>
                            <p class="inside__step-text">{{ item.text }}</p>
                        </li>
                    }
                </ol>
            </div>
        </section>
    `,
    styleUrl: './landing-inside.component.scss',
})
export class LandingInsideComponent {
    protected readonly t = inject(LandingI18n).t;
    protected readonly anchors = LANDING_ANCHORS;
    protected readonly contents = COURSE_CONTENTS;
    /** Номера «01…04» считаем здесь, а не выражением в шаблоне */
    protected readonly flow = LESSON_FLOW.map((step, i) => ({
        ...step,
        num: String(i + 1).padStart(2, '0'),
    }));
}
