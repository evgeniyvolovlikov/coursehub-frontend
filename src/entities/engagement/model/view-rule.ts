/**
 * Когда видеоурок засчитан как просмотренный: зеркало view-policy.ts бекенда.
 * Клиент проверяет порог, только чтобы не слать лишних запросов; решает всё равно сервер.
 *
 * Порог — min(30 с, 25% длительности), «что наступит раньше». Длительность из курса
 * важнее длительности из плеера; в курсе 0 (не размечена) — берём из метаданных видео.
 */
export const LESSON_VIEW_RULE = {
    MAX_REQUIRED_SECONDS: 30,
    MIN_SHARE: 0.25,
} as const;

/** effectiveLessonDuration бекенда; 0 — длительность неизвестна */
export function effectiveLessonDuration(
    storedSeconds: number,
    reportedSeconds: number | null,
): number {
    if (Number.isFinite(storedSeconds) && storedSeconds > 0) return storedSeconds;
    return reportedSeconds !== null && Number.isFinite(reportedSeconds) && reportedSeconds > 0
        ? reportedSeconds
        : 0;
}

/** requiredWatchSeconds бекенда: неизвестная длительность — полные 30 с */
export function requiredWatchSeconds(durationSeconds: number): number {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
        return LESSON_VIEW_RULE.MAX_REQUIRED_SECONDS;
    }
    return Math.min(
        LESSON_VIEW_RULE.MAX_REQUIRED_SECONDS,
        Math.ceil(durationSeconds * LESSON_VIEW_RULE.MIN_SHARE),
    );
}

export interface LessonWatch {
    watchedSeconds: number;
    /** Из плеера; null — метаданные ещё не загружены */
    durationSeconds: number | null;
    /** Из курса (skeleton); 0 — не размечена */
    storedDurationSeconds: number;
}

/** Порог набран — пора отправлять PUT …/view */
export function isLessonWatchQualified(watch: LessonWatch): boolean {
    const duration = effectiveLessonDuration(watch.storedDurationSeconds, watch.durationSeconds);
    return watch.watchedSeconds >= requiredWatchSeconds(duration);
}
