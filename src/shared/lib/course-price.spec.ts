import { describe, expect, it } from 'vitest';

import { coursePriceInput, parseCoursePrice } from './course-price';

describe('course price', () => {
    it.each([
        ['0', 0],
        ['1990,05', 199005],
        ['0.01', 1],
        ['1000000', 100000000],
    ])('parses %s', (input, expected) => {
        expect(parseCoursePrice(input)).toBe(expected);
    });

    it.each(['', '-1', '1e3', '1.001', '1000000.01', null, 10])('rejects %s', (input) => {
        expect(parseCoursePrice(input)).toBeNull();
    });

    it('round trips minor units', () => {
        expect(parseCoursePrice(coursePriceInput(199005))).toBe(199005);
    });
});
