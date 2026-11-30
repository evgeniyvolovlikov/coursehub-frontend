import { describe, expect, it } from 'vitest';

import { WatchTimeTracker } from './watch-time-tracker';

const play = (tracker: WatchTimeTracker, from: number, to: number, step = 0.25): void => {
    for (let time = from; time <= to + 1e-9; time += step) tracker.tick(time);
};

describe('WatchTimeTracker', () => {
    it('непрерывное воспроизведение — сумма отрезков', () => {
        const tracker = new WatchTimeTracker();
        play(tracker, 0, 10);
        expect(tracker.progress.watchedSeconds).toBeCloseTo(10);
    });

    it('перемотка вперёд не засчитывается', () => {
        const tracker = new WatchTimeTracker();
        play(tracker, 0, 5);
        tracker.tick(300);
        play(tracker, 300, 305);
        expect(tracker.progress.watchedSeconds).toBeCloseTo(10);
    });

    it('перемотка назад не засчитывается, повтор того же места — засчитывается', () => {
        const tracker = new WatchTimeTracker();
        play(tracker, 0, 10);
        tracker.tick(2);
        play(tracker, 2, 4);
        expect(tracker.progress.watchedSeconds).toBeCloseTo(12);
    });

    it('после разрыва отрезка (seeking, пауза) первый тик не считается', () => {
        const tracker = new WatchTimeTracker();
        play(tracker, 0, 3);
        tracker.breakSegment();
        tracker.tick(3.5);
        tracker.tick(3.75);
        expect(tracker.progress.watchedSeconds).toBeCloseTo(3.25);
    });

    it('скорость 2×: тик 0,5 с — ещё воспроизведение', () => {
        const tracker = new WatchTimeTracker();
        play(tracker, 0, 10, 0.5);
        expect(tracker.progress.watchedSeconds).toBeCloseTo(10);
    });

    it('итог не больше длительности: 6-секундный ролик по кругу', () => {
        const tracker = new WatchTimeTracker();
        tracker.setDuration(6);
        play(tracker, 0, 6);
        tracker.breakSegment();
        play(tracker, 0, 6);
        expect(tracker.progress).toEqual({ watchedSeconds: 6, durationSeconds: 6 });
    });

    it('reset — новый ролик с нуля; мусорная длительность — null', () => {
        const tracker = new WatchTimeTracker();
        tracker.setDuration(100);
        play(tracker, 0, 5);
        tracker.reset();
        expect(tracker.progress).toEqual({ watchedSeconds: 0, durationSeconds: null });
        tracker.setDuration(Number.NaN);
        expect(tracker.progress.durationSeconds).toBeNull();
    });
});
