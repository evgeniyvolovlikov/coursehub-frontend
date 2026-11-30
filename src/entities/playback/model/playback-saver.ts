/** Позиция ролика, которую нужно донести до сервера */
export interface PlaybackSample {
    lessonId: string;
    positionSeconds: number;
    /** null — плеер ещё не знает длительность */
    durationSeconds: number | null;
}

export type SendPlayback = (sample: PlaybackSample, keepalive: boolean) => void;

/** Сохранять не чаще раза в 15 с: плеер отдаёт позицию каждые 5 с */
export const PLAYBACK_SAVE_INTERVAL_MS = 15_000;
/** Сдвиг меньше секунды — сохранять нечего */
const MIN_POSITION_DELTA_SECONDS = 1;

/**
 * Троттлинг сохранения позиции. Чистая логика без Angular и HTTP — отправку делает send.
 *  - report: обычная точка (раз в 5 с) — уходит, если прошло 15 с с прошлой отправки;
 *  - report(…, true): пауза, конец, смена урока — уходит сразу;
 *  - flush(keepalive): уход со страницы — досылает последнюю неотправленную точку.
 * Первая точка нового урока уходит сразу: урок сразу становится «последним открытым».
 */
export class PlaybackSaver {
    private pending: PlaybackSample | null = null;
    private lastSent: PlaybackSample | null = null;
    private lastSentAt = Number.NEGATIVE_INFINITY;

    constructor(
        private readonly send: SendPlayback,
        private readonly now: () => number = Date.now,
        private readonly intervalMs = PLAYBACK_SAVE_INTERVAL_MS,
    ) {}

    report(sample: PlaybackSample, immediate = false): void {
        // Неотправленная точка прошлого урока не должна потеряться при переключении
        if (this.pending && this.pending.lessonId !== sample.lessonId) this.flush(false);
        this.pending = sample;
        const isNewLesson = this.lastSent?.lessonId !== sample.lessonId;
        if (immediate || isNewLesson || this.now() - this.lastSentAt >= this.intervalMs) {
            this.flush(false);
        }
    }

    flush(keepalive: boolean): void {
        const sample = this.pending;
        this.pending = null;
        if (!sample || this.isDuplicate(sample)) return;
        this.send(sample, keepalive);
        this.lastSent = sample;
        this.lastSentAt = this.now();
    }

    private isDuplicate(sample: PlaybackSample): boolean {
        const last = this.lastSent;
        return (
            last !== null &&
            last.lessonId === sample.lessonId &&
            Math.abs(last.positionSeconds - sample.positionSeconds) < MIN_POSITION_DELTA_SECONDS
        );
    }
}
