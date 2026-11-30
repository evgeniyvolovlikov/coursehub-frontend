import { describe, expect, it } from 'vitest';

import { chartBars, formatDay, formatPercent, funnelRows } from './analytics-format';

describe('analytics-format', () => {
    it('воронка: доли от посетителей и конверсия только между шагами по посетителям', () => {
        const rows = funnelRows([
            { step: 'VISITORS', count: 200 },
            { step: 'LESSON_OPENERS', count: 100 },
            { step: 'VIDEO_STARTERS', count: 50 },
            { step: 'VIDEO_COMPLETERS', count: 10 },
            { step: 'SIGNUPS', count: 8 },
            { step: 'CERTIFICATES', count: 1 },
        ]);
        expect(rows.map((row) => [row.step, row.width, row.ofVisitors, row.fromPrevious])).toEqual([
            ['VISITORS', 100, null, null],
            ['LESSON_OPENERS', 50, 50, 50],
            ['VIDEO_STARTERS', 25, 25, 50],
            ['VIDEO_COMPLETERS', 5, 5, 20],
            ['SIGNUPS', 4, 4, null],
            ['CERTIFICATES', 1, 0.5, null],
        ]);
    });

    it('пустая воронка — без деления на ноль', () => {
        const rows = funnelRows([
            { step: 'VISITORS', count: 0 },
            { step: 'LESSON_OPENERS', count: 0 },
        ]);
        expect(rows.map((row) => [row.width, row.ofVisitors, row.fromPrevious])).toEqual([
            [0, null, null],
            [0, null, null],
        ]);
    });

    it('столбики: высота от максимума, ноль — нулевой столбик', () => {
        const bars = chartBars(
            [
                { date: '2026-10-24', pageViews: 10, visitors: 4 },
                { date: '2026-10-25', pageViews: 5, visitors: 0 },
            ],
            'pageViews',
        );
        expect(bars.map((bar) => [bar.value, bar.height])).toEqual([
            [10, 100],
            [5, 50],
        ]);
        expect(
            chartBars([{ date: '2026-10-25', pageViews: 0, visitors: 0 }], 'visitors')[0]?.height,
        ).toBe(0);
    });

    it('подписи', () => {
        expect(formatDay('2026-10-24')).toBe('24 окт');
        expect(formatPercent(12.5)).toBe('12,5%');
        expect(formatPercent(null)).toBe('—');
    });
});
