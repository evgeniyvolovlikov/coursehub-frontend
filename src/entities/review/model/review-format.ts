import { CourseReviewSummary, REVIEW_RATINGS, ReviewRating } from '@shared/api/contracts';

/** «4,7» — средняя с одним знаком в формате языка интерфейса */
export function formatAverage(average: number | null, locale: string): string {
    if (average === null) return '—';
    return new Intl.NumberFormat(locale, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    }).format(average);
}

/** «21 октября 2026» — дата отзыва на языке интерфейса (zh → zh-CN) */
export function formatReviewDate(iso: string, locale: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date);
}

export interface RatingBar {
    rating: ReviewRating;
    count: number;
    /** Доля от всех отзывов, 0–100 — ширина полоски */
    percent: number;
}

/** Полоски распределения: 5 → 1, как на маркетплейсах */
export function ratingBars(
    summary: Pick<CourseReviewSummary, 'count' | 'distribution'>,
): RatingBar[] {
    return [...REVIEW_RATINGS].reverse().map((rating) => {
        const count = summary.distribution[`${rating}`];
        return {
            rating,
            count,
            percent: summary.count === 0 ? 0 : Math.round((count / summary.count) * 100),
        };
    });
}

/** Заполнение звезды 0–1 для средней 4,7: ★★★★ и ★ на 70% */
export function starFill(value: number, index: number): number {
    return Math.min(1, Math.max(0, value - index));
}
