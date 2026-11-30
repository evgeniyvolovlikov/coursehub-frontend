/**
 * Позиция просмотра урока в localStorage: «продолжить с того же места».
 * Хранится по ключу урока, а не по URL видео: ссылка на CDN может меняться (подпись, кэш).
 */

const STORAGE_PREFIX = 'ngalg.video-position.';

/** Меньше — нечего продолжать, начинаем сначала */
const MIN_RESUME_SECONDS = 5;
/** Ближе к концу — урок досмотрен, следующий запуск начинается сначала */
const END_MARGIN_SECONDS = 15;

const keyOf = (resumeKey: string): string => `${STORAGE_PREFIX}${resumeKey}`;

// localStorage недоступен в приватном режиме части браузеров: позиция просто не сохранится
export function readPosition(storage: Storage | null, resumeKey: string): number | null {
    try {
        const raw = storage?.getItem(keyOf(resumeKey));
        const value = raw === null || raw === undefined ? NaN : Number(raw);
        return Number.isFinite(value) && value > 0 ? value : null;
    } catch {
        return null;
    }
}

export function writePosition(storage: Storage | null, resumeKey: string, seconds: number): void {
    try {
        storage?.setItem(keyOf(resumeKey), String(Math.floor(seconds)));
    } catch {
        /* позиция не сохранится между сессиями */
    }
}

export function clearPosition(storage: Storage | null, resumeKey: string): void {
    try {
        storage?.removeItem(keyOf(resumeKey));
    } catch {
        /* нечего очищать */
    }
}

/** С какой секунды продолжить или null — начать сначала */
export function resumeTimeFor(saved: number | null, duration: number): number | null {
    if (saved === null || !Number.isFinite(duration) || duration <= 0) return null;
    if (saved < MIN_RESUME_SECONDS || saved > duration - END_MARGIN_SECONDS) return null;
    return saved;
}
