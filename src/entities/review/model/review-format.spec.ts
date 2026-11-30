import { describe, expect, it } from 'vitest';

import { formatAverage, formatReviewDate, ratingBars, starFill } from './review-format';

describe('review-format', () => {
    it('средняя — с одним знаком по правилам языка', () => {
        expect(formatAverage(4.7, 'ru')).toBe('4,7');
        expect(formatAverage(5, 'en')).toBe('5.0');
        expect(formatAverage(null, 'ru')).toBe('—');
    });

    it('полоски: от 5 к 1, проценты от общего числа', () => {
        const bars = ratingBars({
            count: 4,
            distribution: { '1': 0, '2': 0, '3': 1, '4': 1, '5': 2 },
        });
        expect(bars.map((bar) => [bar.rating, bar.count, bar.percent])).toEqual([
            [5, 2, 50],
            [4, 1, 25],
            [3, 1, 25],
            [2, 0, 0],
            [1, 0, 0],
        ]);
        expect(
            ratingBars({ count: 0, distribution: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 } })[0]
                ?.percent,
        ).toBe(0);
    });

    it('заполнение звёзд для дробной средней', () => {
        expect([0, 1, 2, 3, 4].map((i) => starFill(4.7, i).toFixed(1))).toEqual([
            '1.0',
            '1.0',
            '1.0',
            '1.0',
            '0.7',
        ]);
    });

    it('дата отзыва на языке интерфейса', () => {
        expect(formatReviewDate('2026-10-21T12:00:00.000Z', 'ru')).toBe('21 октября 2026 г.');
        expect(formatReviewDate('nope', 'ru')).toBe('');
    });
});
