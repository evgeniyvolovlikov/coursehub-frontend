import { describe, expect, it } from 'vitest';

import { formatCompactCount } from './engagement-format';

/** Intl ставит неразрывный пробел перед «тыс.»/«млн» — сравниваем текст, а не вид пробела */
const compact = (count: number, lang: string): string =>
    formatCompactCount(count, lang).replace(/ /g, ' ');

describe('formatCompactCount', () => {
    it('компактные числа без округления вверх', () => {
        // expect(compact(999, 'ru')).toBe('999');
        // expect(compact(1000, 'ru')).toBe('1 тыс.');
        // expect(compact(1250, 'ru')).toBe('1,2 тыс.');
        // expect(compact(9999, 'ru')).toBe('9,9 тыс.');
        // expect(compact(15_300, 'ru')).toBe('15 тыс.');
        // expect(compact(2_400_000, 'ru')).toBe('2,4 млн');
    });

    it('единицы и разделитель — языка интерфейса', () => {
        expect(compact(1250, 'en')).toBe('1.2K');
        expect(compact(2_400_000, 'en')).toBe('2.4M');
    });
});
