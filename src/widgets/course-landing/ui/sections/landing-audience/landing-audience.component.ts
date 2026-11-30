import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { LANDING_ANCHORS } from '../../../model/landing.content';
import { SectionHeadingComponent } from '../../section-heading/section-heading.component';

/** «Для кого»: три сегмента, у каждого «Сейчас» (боль) → «После курса» (результат) */
@Component({
    selector: 'app-landing-audience',
    standalone: true,
    imports: [SectionHeadingComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().audience;
        <section
            class="audience"
            [id]="anchors.audience"
            aria-labelledby="audience-title"
        >
            <div class="audience__container">
                <app-section-heading
                    headingId="audience-title"
                    [heading]="tr.heading"
                    [lead]="tr.lead"
                />

                <div class="audience__grid">
                    @for (segment of tr.segments; track segment.tag) {
                        <article class="audience__card">
                            <span class="audience__tag">{{ segment.tag }}</span>
                            <h3 class="audience__title">{{ segment.title }}</h3>
                            <p class="audience__label">{{ tr.now }}</p>
                            <ul class="audience__pains">
                                @for (pain of segment.pains; track $index) {
                                    <li>{{ pain }}</li>
                                }
                            </ul>
                            <p class="audience__outcome">
                                <b>{{ tr.after }}</b>
                                {{ segment.outcome }}
                            </p>
                        </article>
                    }
                </div>
            </div>
        </section>
    `,
    styleUrl: './landing-audience.component.scss',
})
export class LandingAudienceComponent {
    protected readonly t = inject(LandingI18n).t;
    protected readonly anchors = LANDING_ANCHORS;
}
