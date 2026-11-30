import { describe, expect, it } from 'vitest';

import { LEGAL_DOC_IDS, LEGAL_VERSION, isLegalDocId } from './legal.config';

describe('legal.config', () => {
    it('редакция — дата ГГГГ-ММ-ДД', () => {
        expect(/^\d{4}-\d{2}-\d{2}$/.test(LEGAL_VERSION)).toBe(true);
        expect(Number.isNaN(Date.parse(LEGAL_VERSION))).toBe(false);
    });

    it('документы сайта', () => {
        expect([...LEGAL_DOC_IDS]).toEqual([
            'privacy',
            'consent',
            'publication',
            'terms',
            'cookies',
        ]);
        expect(isLegalDocId('terms')).toBe(true);
        expect(isLegalDocId('publication')).toBe(true);
        expect(isLegalDocId('offer')).toBe(false);
    });
});
