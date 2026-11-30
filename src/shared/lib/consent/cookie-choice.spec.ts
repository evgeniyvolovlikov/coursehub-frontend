import { describe, expect, it } from 'vitest';

import { parseCookieChoice } from './cookie-choice';

describe('parseCookieChoice', () => {
    const version = '2026-10-29';

    it('выбор текущей редакции читается', () => {
        expect(parseCookieChoice(JSON.stringify({ choice: 'all', version }), version)).toBe('all');
        expect(parseCookieChoice(JSON.stringify({ choice: 'necessary', version }), version)).toBe(
            'necessary',
        );
    });

    it('выбор по старой редакции — спрашиваем заново', () => {
        expect(
            parseCookieChoice(JSON.stringify({ choice: 'all', version: '2026-01-01' }), version),
        ).toBeNull();
    });

    it('пусто, битый JSON и чужие значения — выбора нет', () => {
        for (const raw of [null, '', '{', 'all', JSON.stringify({ choice: 'maybe', version })]) {
            expect(parseCookieChoice(raw, version)).toBeNull();
        }
    });
});
