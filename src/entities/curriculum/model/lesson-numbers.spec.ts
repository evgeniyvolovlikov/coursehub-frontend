import { describe, expect, it } from 'vitest';

import { formatLessonNumbers, parseLessonNumbers } from './lesson-numbers';

describe('parseLessonNumbers', () => {
    it('номера и диапазоны, как в колонке «Уроки» плана статей', () => {
        expect(parseLessonNumbers('12–14, 28')).toEqual({ numbers: [12, 13, 14, 28], invalid: [] });
        expect(parseLessonNumbers('32,79')).toEqual({ numbers: [32, 79], invalid: [] });
        expect(parseLessonNumbers(' 28 ')).toEqual({ numbers: [28], invalid: [] });
    });

    it('дефис, тире и пробелы вокруг диапазона; дубли схлопываются', () => {
        expect(parseLessonNumbers('12-14; 13 — 15 14').numbers).toEqual([12, 13, 14, 15]);
        expect(parseLessonNumbers('12 - 14').numbers).toEqual([12, 13, 14]);
    });

    it('пустая строка — пустой список без ошибок', () => {
        expect(parseLessonNumbers('')).toEqual({ numbers: [], invalid: [] });
        expect(parseLessonNumbers(' , ')).toEqual({ numbers: [], invalid: [] });
    });

    it('мусор, ноль, перевёрнутые и огромные диапазоны — в invalid', () => {
        expect(parseLessonNumbers('abc, 0, 14–12, 1–1000, 12-, 7').invalid).toEqual([
            'abc',
            '0',
            '14–12',
            '1–1000',
            '12-',
        ]);
        expect(parseLessonNumbers('abc, 7').numbers).toEqual([7]);
    });
});

describe('formatLessonNumbers', () => {
    it('сворачивает подряд идущие номера и обратим с parseLessonNumbers', () => {
        expect(formatLessonNumbers([7, 1, 2, 3, 3, 9, 10])).toBe('1–3, 7, 9–10');
        expect(formatLessonNumbers([])).toBe('');
        expect(parseLessonNumbers(formatLessonNumbers([12, 13, 14, 28])).numbers).toEqual([
            12, 13, 14, 28,
        ]);
    });
});
