/** Общие правила форм секций и категорий навигации (DRY для двух модалок) */

export const NAVIGATION_TITLE_MIN_LENGTH = 2;

/**
 * `<input type="number">` через CVA приходит строкой, пустое поле — ''.
 * Бекенд требует @IsInt(): округляем и не пускаем отрицательные значения.
 */
export function toOrderIndex(value: unknown): number {
    const parsed = Math.round(Number(value));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}
