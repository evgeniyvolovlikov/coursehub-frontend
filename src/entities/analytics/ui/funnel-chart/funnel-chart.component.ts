import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { AnalyticsSummary } from '@shared/api/contracts';
import { LanguageStore } from '@shared/i18n';

import { formatPercent, funnelRows } from '../../model/analytics-format';

/**
 * Воронка: горизонтальные полосы одного цвета, число и проценты — текстом рядом
 * (цвет не несёт смысла). Конверсия «от предыдущего» — только между шагами,
 * посчитанными по посетителям.
 */
@Component({
    selector: 'app-funnel-chart',
    imports: [TranslocoPipe],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <ol class="funnel-chart">
            @for (row of rows(); track row.step) {
                <li class="funnel-chart__row">
                    <div class="funnel-chart__meta">
                        <span class="funnel-chart__label">{{ row.labelKey | transloco }}</span>
                        <span class="funnel-chart__value">
                            <strong>{{ row.count }}</strong>
                            @if (row.ofVisitors !== null) {
                                <span class="funnel-chart__share">{{
                                    'analytics.funnel.ofVisitors'
                                        | transloco: { percent: percent(row.ofVisitors) }
                                }}</span>
                            }
                            @if (row.fromPrevious !== null) {
                                <span class="funnel-chart__share">{{
                                    'analytics.funnel.fromPrevious'
                                        | transloco: { percent: percent(row.fromPrevious) }
                                }}</span>
                            }
                        </span>
                    </div>
                    <span
                        class="funnel-chart__track"
                        aria-hidden="true"
                    >
                        <span
                            class="funnel-chart__bar"
                            [style.width.%]="row.width"
                        ></span>
                    </span>
                </li>
            }
        </ol>
    `,
    styleUrl: './funnel-chart.component.scss',
})
export class FunnelChartComponent {
    private readonly language = inject(LanguageStore);
    readonly funnel = input.required<AnalyticsSummary['funnel']>();

    protected readonly rows = computed(() => funnelRows(this.funnel()));
    protected percent(value: number | null): string {
        return formatPercent(value, this.language.lang());
    }
}
