import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { AnalyticsSummary } from '@shared/api/contracts';
import { LanguageStore, injectTranslate } from '@shared/i18n';

import { chartBars, formatCount } from '../../model/analytics-format';

type Metric = 'visitors' | 'pageViews';

const METRIC_LABEL_KEYS: Readonly<Record<Metric, string>> = {
    visitors: 'analytics.metric.visitors',
    pageViews: 'analytics.metric.pageViews',
};

/**
 * Трафик по дням: одна величина за раз (переключатель), столбики одного цвета —
 * легенда не нужна, название величины в заголовке. Подсказка — при наведении и фокусе
 * с клавиатуры; те же числа есть в таблице «по дням» под графиком.
 */
@Component({
    selector: 'app-traffic-chart',
    imports: [TranslocoPipe],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="traffic-chart">
            <div class="traffic-chart__head">
                <h3 class="traffic-chart__title">
                    {{ 'analytics.chart.title' | transloco: { metric: metricLabel() } }}
                </h3>
                <div
                    class="traffic-chart__switch"
                    role="group"
                    [attr.aria-label]="'analytics.chart.switch' | transloco"
                >
                    @for (option of metrics; track option) {
                        <button
                            type="button"
                            class="traffic-chart__switch-button"
                            [class.is-active]="metric() === option"
                            [attr.aria-pressed]="metric() === option"
                            (click)="metric.set(option)"
                        >
                            {{ labels[option] | transloco }}
                        </button>
                    }
                </div>
            </div>

            <div class="traffic-chart__plot">
                <span
                    class="traffic-chart__max"
                    aria-hidden="true"
                    >{{ maxLabel() }}</span
                >
                <ol
                    class="traffic-chart__bars"
                    [attr.aria-label]="
                        'analytics.chart.title' | transloco: { metric: metricLabel() }
                    "
                >
                    @for (bar of bars(); track bar.date) {
                        <li
                            class="traffic-chart__slot"
                            tabindex="0"
                            [attr.aria-label]="
                                'analytics.chart.bar'
                                    | transloco: { date: bar.label, value: bar.value }
                            "
                        >
                            <span
                                class="traffic-chart__bar"
                                [class.traffic-chart__bar--empty]="bar.value === 0"
                                [style.height.%]="bar.height"
                            ></span>
                            <span
                                class="traffic-chart__tooltip"
                                aria-hidden="true"
                            >
                                <span class="traffic-chart__tooltip-date">{{ bar.label }}</span>
                                <strong>{{ bar.value }}</strong>
                            </span>
                        </li>
                    }
                </ol>
            </div>

            <div
                class="traffic-chart__axis"
                aria-hidden="true"
            >
                <span>{{ firstLabel() }}</span>
                <span>{{ lastLabel() }}</span>
            </div>
        </div>
    `,
    styleUrl: './traffic-chart.component.scss',
})
export class TrafficChartComponent {
    private readonly language = inject(LanguageStore);
    private readonly translate = injectTranslate();
    readonly daily = input.required<AnalyticsSummary['daily']>();

    protected readonly metrics: readonly Metric[] = ['visitors', 'pageViews'];
    protected readonly labels = METRIC_LABEL_KEYS;
    protected readonly metric = signal<Metric>('visitors');

    protected readonly metricLabel = computed(() =>
        this.translate(METRIC_LABEL_KEYS[this.metric()]),
    );
    protected readonly bars = computed(() =>
        chartBars(this.daily(), this.metric(), this.language.lang()),
    );
    protected readonly maxLabel = computed(() =>
        formatCount(Math.max(0, ...this.bars().map((bar) => bar.value)), this.language.lang()),
    );
    protected readonly firstLabel = computed(() => this.bars()[0]?.label ?? '');
    protected readonly lastLabel = computed(() => this.bars().at(-1)?.label ?? '');
}
