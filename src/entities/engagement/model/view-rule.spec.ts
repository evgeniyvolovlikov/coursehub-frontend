import { describe, expect, it } from 'vitest';

import { effectiveLessonDuration, isLessonWatchQualified, requiredWatchSeconds } from './view-rule';

describe('view-rule: зеркало view-policy.ts бекенда', () => {
    it.each([
        [60, 15],
        [120, 30],
        [1800, 30],
        [6, 2],
        [0, 30],
    ] as const)('урок %i с → нужно %i с', (duration, required) => {
        expect(requiredWatchSeconds(duration)).toBe(required);
    });

    it('длительность из курса важнее плеера; 0 в курсе — из плеера', () => {
        expect(effectiveLessonDuration(600, 6)).toBe(600);
        expect(effectiveLessonDuration(0, 6)).toBe(6);
        expect(effectiveLessonDuration(0, null)).toBe(0);
    });

    it('6-секундный ролик без разметки засчитывается через 2 с', () => {
        const watch = { durationSeconds: 6, storedDurationSeconds: 0 };
        expect(isLessonWatchQualified({ ...watch, watchedSeconds: 1.9 })).toBe(false);
        expect(isLessonWatchQualified({ ...watch, watchedSeconds: 2 })).toBe(true);
    });

    it('плеер ещё не знает длительность — ждём полные 30 с', () => {
        expect(
            isLessonWatchQualified({
                watchedSeconds: 10,
                durationSeconds: null,
                storedDurationSeconds: 0,
            }),
        ).toBe(false);
    });
});
