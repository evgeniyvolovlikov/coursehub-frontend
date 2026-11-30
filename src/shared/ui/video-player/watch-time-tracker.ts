/**
 * Сколько видео реально проиграно: сумма отрезков между соседними timeupdate.
 * Перемотка вперёд не засчитывается (скачок времени больше одного тика), назад — тоже
 * (отрицательная разница), пауза — нет новых тиков. Повторный просмотр того же места
 * засчитывается, но итог не больше длительности ролика: сервер считает «больше
 * длительности» подделкой.
 *
 * Чистый класс без DOM: плеер передаёт currentTime, тесты — числа.
 */

/**
 * timeupdate приходит каждые ~250 мс; на скорости 2× это ~0,5 с видео. Разница больше
 * этого порога — перемотка, а не воспроизведение.
 */
export const MAX_PLAYBACK_TICK_SECONDS = 1.5;

export interface VideoWatchProgress {
    /** Реально проигранные секунды, не больше длительности */
    watchedSeconds: number;
    /** Из метаданных видео; null — ещё не загружены */
    durationSeconds: number | null;
}

export class WatchTimeTracker {
    private watched = 0;
    private lastTime: number | null = null;
    private duration: number | null = null;

    get progress(): VideoWatchProgress {
        const watchedSeconds =
            this.duration === null ? this.watched : Math.min(this.watched, this.duration);
        return { watchedSeconds, durationSeconds: this.duration };
    }

    /** Новый ролик: накопленное обнуляется */
    reset(): void {
        this.watched = 0;
        this.lastTime = null;
        this.duration = null;
    }

    setDuration(seconds: number): void {
        this.duration = Number.isFinite(seconds) && seconds > 0 ? seconds : null;
    }

    /** timeupdate во время воспроизведения */
    tick(currentTime: number): void {
        if (!Number.isFinite(currentTime)) return;
        if (this.lastTime !== null) {
            const delta = currentTime - this.lastTime;
            if (delta > 0 && delta <= MAX_PLAYBACK_TICK_SECONDS) this.watched += delta;
        }
        this.lastTime = currentTime;
    }

    /** seeking / pause / ended: следующий тик начнёт новый отрезок */
    breakSegment(): void {
        this.lastTime = null;
    }
}
