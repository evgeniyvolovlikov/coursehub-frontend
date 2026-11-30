import { AnalyticsSummary, FunnelStep } from '@shared/api/contracts';

/** Название шага воронки — ключ словаря */
export const FUNNEL_LABEL_KEYS: Readonly<Record<FunnelStep, string>> = {
    VISITORS: 'analytics.funnel.VISITORS',
    LESSON_OPENERS: 'analytics.funnel.LESSON_OPENERS',
    VIDEO_STARTERS: 'analytics.funnel.VIDEO_STARTERS',
    VIDEO_COMPLETERS: 'analytics.funnel.VIDEO_COMPLETERS',
    SIGNUPS: 'analytics.funnel.SIGNUPS',
    CERTIFICATES: 'analytics.funnel.CERTIFICATES',
};

/**
 * Шаги, которые считаются по суточному хэшу посетителя; регистрации и сертификаты —
 * из своих таблиц, поэтому к ним «конверсия от предыдущего шага» неприменима.
 */
const VISITOR_STEPS: ReadonlySet<FunnelStep> = new Set([
    'VISITORS',
    'LESSON_OPENERS',
    'VIDEO_STARTERS',
    'VIDEO_COMPLETERS',
]);

export interface FunnelRow {
    step: FunnelStep;
    /** Ключ словаря */
    labelKey: string;
    count: number;
    /** Ширина полосы: доля от максимума воронки, 0–100 */
    width: number;
    /** % от посетителей; null — посетителей нет */
    ofVisitors: number | null;
    /** % от предыдущего шага по посетителям; null — первый шаг или шаг не по посетителям */
    fromPrevious: number | null;
}

const percent = (part: number, whole: number): number | null =>
    whole > 0 ? Math.round((part / whole) * 1000) / 10 : null;

export function funnelRows(funnel: AnalyticsSummary['funnel']): FunnelRow[] {
    const max = Math.max(0, ...funnel.map((entry) => entry.count));
    const visitors = funnel.find((entry) => entry.step === 'VISITORS')?.count ?? 0;
    return funnel.map((entry, index) => {
        const previous = funnel[index - 1];
        const chained =
            previous !== undefined &&
            VISITOR_STEPS.has(entry.step) &&
            VISITOR_STEPS.has(previous.step);
        return {
            step: entry.step,
            labelKey: FUNNEL_LABEL_KEYS[entry.step],
            count: entry.count,
            width: max > 0 ? Math.round((entry.count / max) * 100) : 0,
            ofVisitors: entry.step === 'VISITORS' ? null : percent(entry.count, visitors),
            fromPrevious: chained ? percent(entry.count, previous.count) : null,
        };
    });
}

export interface ChartBar {
    date: string;
    value: number;
    /** Высота столбика: доля от максимума, 0–100 */
    height: number;
    label: string;
}

/** «24 окт» / «Oct 24» / «10月24日» — подпись дня; даты в UTC, как их считает сервер */
export function formatDay(date: string, locale = 'ru'): string {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return date;
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })
        .format(parsed)
        .replace('.', '');
}

export function chartBars(
    daily: AnalyticsSummary['daily'],
    metric: 'visitors' | 'pageViews',
    locale = 'ru',
): ChartBar[] {
    const max = Math.max(0, ...daily.map((day) => day[metric]));
    return daily.map((day) => ({
        date: day.date,
        value: day[metric],
        height: max > 0 ? (day[metric] / max) * 100 : 0,
        label: formatDay(day.date, locale),
    }));
}

/** «1,2 тыс.» / «1.2K» — компактное число для плиток */
export function formatCount(value: number, locale = 'ru'): string {
    return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
        value,
    );
}

export function formatPercent(value: number | null, locale = 'ru'): string {
    return value === null
        ? '—'
        : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)}%`;
}
