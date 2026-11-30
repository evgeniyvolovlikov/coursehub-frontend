import { MAX_COURSE_PRICE_MINOR } from '../api/contracts/course.contract';

/** Ввод в рублях: без округления float и без неоднозначных разделителей тысяч. */
export function parseCoursePrice(value: unknown): number | null {
    if (typeof value !== 'string' || !/^\d{1,7}(?:[.,]\d{1,2})?$/.test(value)) return null;
    const [rubles = '0', fraction = ''] = value.split(/[.,]/);
    const minor = Number(rubles) * 100 + Number(fraction.padEnd(2, '0'));
    return minor <= MAX_COURSE_PRICE_MINOR ? minor : null;
}

export function coursePriceInput(minor: number): string {
    const rubles = Math.floor(minor / 100);
    const fraction = String(minor % 100).padStart(2, '0');
    return `${rubles}.${fraction}`;
}
