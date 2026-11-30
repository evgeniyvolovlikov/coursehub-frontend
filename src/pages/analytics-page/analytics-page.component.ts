import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    signal,
    untracked,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import {
    AnalyticsApiService,
    FunnelChartComponent,
    TrafficChartComponent,
    formatCount,
    formatDay,
} from '@entities/analytics';

import { getErrorMessage } from '@shared/api/api-error';
import { AnalyticsSummary } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectDemoMode } from '@shared/config/environment.config';
import { LanguageStore, injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { CardComponent } from '@shared/ui/card';

const PERIODS = [7, 30, 90] as const;
type Period = (typeof PERIODS)[number];

interface Tile {
    label: string;
    value: string;
    hint: string;
}

/**
 * Дашборд аналитики (админ): плитки итогов, трафик по дням, воронка и топы.
 * Данные — своя аналитика без cookie: «посетитель» уникален в пределах суток,
 * поэтому за период это сумма суточных уникальных, а не люди за весь период.
 */
@Component({
    selector: 'app-analytics-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CardComponent,
        ButtonComponent,
        TrafficChartComponent,
        FunnelChartComponent,
        TranslocoPipe,
    ],
    templateUrl: './analytics-page.component.html',
    styleUrl: './analytics-page.component.scss',
})
export class AnalyticsPageComponent {
    private readonly language = inject(LanguageStore);
    private readonly translate = injectTranslate();
    private readonly api = inject(AnalyticsApiService);
    private readonly request = createLatestRequest();

    protected readonly demoMode = injectDemoMode();
    protected readonly periods = PERIODS;
    /** Название способа входа — те же ключи, что у кнопок входа */
    protected readonly providerLabelKey: Readonly<
        Record<AnalyticsSummary['signupsByProvider'][number]['provider'], string>
    > = {
        GITHUB: 'auth.providers.github',
        GOOGLE: 'auth.providers.google',
        YANDEX: 'auth.providers.yandex',
    };
    protected readonly period = signal<Period>(30);
    protected readonly summary = signal<AnalyticsSummary | null>(null);
    protected readonly error = signal<string | null>(null);
    protected readonly loading = this.request.loading;

    protected readonly tiles = computed((): Tile[] => {
        const summary = this.summary();
        if (!summary) return [];
        const count = (step: string): number =>
            summary.funnel.find((entry) => entry.step === step)?.count ?? 0;
        const t = this.translate;
        const lang = this.language.lang();
        return [
            {
                label: t('analytics.tiles.visitors'),
                value: formatCount(summary.totals.visitors, lang),
                hint: t('analytics.tiles.visitorsHint'),
            },
            {
                label: t('analytics.tiles.pageViews'),
                value: formatCount(summary.totals.pageViews, lang),
                hint: t('analytics.tiles.pageViewsHint'),
            },
            {
                label: t('analytics.tiles.signups'),
                value: formatCount(count('SIGNUPS'), lang),
                hint: t('analytics.tiles.signupsHint'),
            },
            {
                label: t('analytics.tiles.certificates'),
                value: formatCount(count('CERTIFICATES'), lang),
                hint: t('analytics.tiles.certificatesHint'),
            },
        ];
    });

    protected readonly rangeLabel = computed(() => {
        const daily = this.summary()?.daily ?? [];
        const first = daily[0];
        const last = daily.at(-1);
        return first && last ? `${this.formatDay(first.date)} — ${this.formatDay(last.date)}` : '';
    });

    protected formatDay(date: string): string {
        return formatDay(date, this.language.lang());
    }

    constructor() {
        effect(() => {
            const days = this.period();
            untracked(() => this.load(days));
        });
    }

    protected retry(): void {
        this.load(this.period());
    }

    private load(days: number): void {
        this.error.set(null);
        this.request.run(this.api.summary(days), {
            next: (summary) => this.summary.set(summary),
            error: (err: unknown) =>
                this.error.set(getErrorMessage(err, this.translate('analytics.page.loadError'))),
        });
    }
}
