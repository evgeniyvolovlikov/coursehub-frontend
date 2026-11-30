import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { injectDemoMode } from '@shared/config/environment.config';
import { IconComponent } from '@shared/ui/icon';

import { LandingI18n } from '../../../model/i18n/landing-i18n';
import { BENEFITS, COMPARISON } from '../../../model/landing.content';
import { SectionHeadingComponent } from '../../section-heading/section-heading.component';

/** «Почему наши видеоуроки работают»: 6 преимуществ + сравнение с бесплатными роликами */
@Component({
    selector: 'app-landing-benefits',
    standalone: true,
    imports: [IconComponent, SectionHeadingComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let tr = t().benefits;
        <section
            class="benefits"
            aria-labelledby="benefits-title"
        >
            <div class="benefits__container">
                <app-section-heading
                    headingId="benefits-title"
                    [heading]="tr.heading"
                    [lead]="tr.lead"
                />

                <ul class="benefits__grid">
                    @for (benefit of benefits; track benefit.id) {
                        @let item = tr.items[benefit.id];
                        <li class="benefits__card">
                            <!-- Иконка в строку с заголовком, без плашки: плашка над H3 — шаблон «ИИ-карточки» -->
                            <div class="benefits__head">
                                <app-icon
                                    class="benefits__icon"
                                    [name]="benefit.icon"
                                    size="m"
                                />
                                <h3 class="benefits__title">{{ item.title }}</h3>
                            </div>
                            <p class="benefits__text">{{ item.text }}</p>
                        </li>
                    }
                </ul>

                @if (!demoMode) {
                    <!-- Уже md строки таблицы — карточки (без горизонтального скролла);
                         tabindex оставлен для промежуточных ширин, где таблица ещё может скроллиться -->
                    <div
                        class="benefits__table-box"
                        tabindex="0"
                        role="region"
                        [attr.aria-label]="tr.table.regionLabel"
                    >
                        <table class="benefits__table">
                            <caption class="benefits__sr-only">
                                {{
                                    tr.table.caption
                                }}
                            </caption>
                            <thead>
                                <tr>
                                    <th scope="col">{{ tr.table.criterion }}</th>
                                    <th scope="col">{{ tr.table.typical }}</th>
                                    <th
                                        scope="col"
                                        class="benefits__ours"
                                    >
                                        {{ tr.table.ours }}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (rowId of comparison; track rowId) {
                                    @let row = tr.table.rows[rowId];
                                    <tr>
                                        <th scope="row">{{ row.criterion }}</th>
                                        <td [attr.data-label]="tr.table.typical">
                                            {{ row.typical }}
                                        </td>
                                        <td
                                            class="benefits__ours"
                                            [attr.data-label]="tr.table.ours"
                                        >
                                            {{ row.ours }}
                                        </td>
                                    </tr>
                                }
                            </tbody>
                        </table>
                    </div>
                }
            </div>
        </section>
    `,
    styleUrl: './landing-benefits.component.scss',
})
export class LandingBenefitsComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly t = inject(LandingI18n).t;
    protected readonly benefits = BENEFITS;
    protected readonly comparison = COMPARISON;
}
