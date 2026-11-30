/**
 * Сквозные номера уроков в тексте: «12–14, 28» ⇄ [12, 13, 14, 28].
 * Формат — как в колонке «Уроки» плана статей: запятые, диапазоны через «–» или «-».
 */

export interface LessonNumbersParseResult {
    /** Уникальные номера по возрастанию */
    numbers: number[];
    /** Фрагменты, которые не удалось разобрать: «12-», «abc», «14–12» */
    invalid: string[];
}

/** Защита от «1–100000»: в курсе 172 урока, у статьи плана — до трёх */
const MAX_RANGE_SIZE = 200;

export function parseLessonNumbers(text: string): LessonNumbersParseResult {
    const numbers = new Set<number>();
    const invalid: string[] = [];

    // «12 - 14» → «12-14»: пробелы вокруг тире не должны разрывать диапазон
    const normalized = text.replace(/\s*([–—-])\s*/g, '$1');

    for (const raw of normalized.split(/[,;\s]+/)) {
        const part = raw.trim();
        if (!part) continue;

        const range = /^(\d+)[–—-](\d+)$/.exec(part);
        const single = /^\d+$/.exec(part);

        if (range) {
            const from = Number(range[1]);
            const to = Number(range[2]);
            if (from < 1 || to < from || to - from >= MAX_RANGE_SIZE) {
                invalid.push(part);
                continue;
            }
            for (let n = from; n <= to; n++) numbers.add(n);
        } else if (single && Number(part) >= 1) {
            numbers.add(Number(part));
        } else {
            invalid.push(part);
        }
    }

    return { numbers: [...numbers].sort((a, b) => a - b), invalid };
}

/** [1, 2, 3, 7, 9, 10] → «1–3, 7, 9–10» — как formatNumberList бекенда */
export function formatLessonNumbers(numbers: readonly number[]): string {
    const sorted = [...new Set(numbers)].sort((a, b) => a - b);
    const parts: string[] = [];

    for (let i = 0; i < sorted.length; i++) {
        const start = sorted[i] as number;
        let end = start;
        while (sorted[i + 1] === end + 1) end = sorted[++i] as number;
        parts.push(end === start ? String(start) : `${start}–${end}`);
    }

    return parts.join(', ');
}
