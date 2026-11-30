import { describe, expect, it } from 'vitest';

import { AnalyticsEventDto } from '../../api/contracts';
import { AnalyticsQueue, isTrackingDisabled, pagePath } from './analytics-queue';

const view = (path: string): AnalyticsEventDto => ({ name: 'PAGE_VIEW', path });

describe('AnalyticsQueue', () => {
    it('сигналит о полной пачке на 20-м событии', () => {
        const queue = new AnalyticsQueue(() => undefined);
        const full = Array.from({ length: 20 }, (_, i) => queue.push(view(`/${i}`)));
        expect(full.indexOf(true)).toBe(19);
    });

    it('сбрасывает пачками по 20 и очищается', () => {
        const batches: number[] = [];
        const queue = new AnalyticsQueue((events) => batches.push(events.length));
        for (let i = 0; i < 45; i++) queue.push(view('/'));
        queue.flush(true);
        expect(batches).toEqual([20, 20, 5]);
        expect(queue.size).toBe(0);
    });

    it('при переполнении отбрасывает самые старые', () => {
        const sent: string[] = [];
        const queue = new AnalyticsQueue((events) => sent.push(...events.map((e) => e.path)), 3);
        ['/a', '/b', '/c', '/d'].forEach((path) => queue.push(view(path)));
        queue.flush(false);
        expect(sent).toEqual(['/b', '/c', '/d']);
    });

    it('Do Not Track и GPC выключают сбор', () => {
        expect(isTrackingDisabled({ doNotTrack: '1' } as Navigator)).toBe(true);
        expect(
            isTrackingDisabled({
                doNotTrack: null,
                globalPrivacyControl: true,
            } as unknown as Navigator),
        ).toBe(true);
        expect(isTrackingDisabled({ doNotTrack: null } as Navigator)).toBe(false);
        expect(isTrackingDisabled(undefined)).toBe(true);
    });

    it('путь страницы — без query и hash', () => {
        expect(pagePath('/courses/x?lesson=1&comment=2#top')).toBe('/courses/x');
        expect(pagePath('')).toBe('/');
    });
});
