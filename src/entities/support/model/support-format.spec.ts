import { describe, expect, it } from 'vitest';

import { countOpenTickets, formatSupportDate } from './support-format';

describe('support-format', () => {
    it('считает только обращения без ответа', () => {
        expect(
            countOpenTickets([{ status: 'OPEN' }, { status: 'ANSWERED' }, { status: 'OPEN' }]),
        ).toBe(2);
        expect(countOpenTickets([])).toBe(0);
    });

    it('дата — в формате языка интерфейса', () => {
        const iso = '2026-10-27T15:30:00.000Z';
        expect(formatSupportDate(iso, 'ru')).toContain('2026');
        expect(formatSupportDate(iso, 'en')).toContain('Oct');
    });
});
