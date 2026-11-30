/**
 * Позиция плавающей кнопки, прилипающей к краю экрана: сторона (слева/справа) и высота.
 * Высота хранится долей доступного диапазона (0 — у верхнего края, 1 — у нижнего),
 * а не пикселями: после поворота телефона или смены размера окна кнопка остаётся
 * «на том же месте» относительно экрана и не уезжает за его пределы.
 */
export type DockSide = 'left' | 'right';

export interface DockPosition {
    readonly side: DockSide;
    /** 0…1: доля диапазона от верхнего отступа до нижнего */
    readonly ratio: number;
}

export interface DockRect {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
}

export interface DockViewport {
    readonly width: number;
    readonly height: number;
}

/** Справа внизу — как кнопка стояла до перетаскивания */
export const DEFAULT_DOCK: DockPosition = { side: 'right', ratio: 1 };

/** Отступ кнопки от краёв экрана, px (как --unit-4) */
export const DOCK_MARGIN_PX = 16;

/** Шаг перемещения по вертикали с клавиатуры (Shift + ↑/↓) */
export const DOCK_KEYBOARD_STEP = 0.1;

const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value));

/** Сторона, к которой ближе центр кнопки */
export function dockSideFor(centerX: number, viewportWidth: number): DockSide {
    return centerX < viewportWidth / 2 ? 'left' : 'right';
}

/** Вертикальный диапазон, в котором кнопка целиком видна с отступами */
function verticalRange(viewportHeight: number, size: number, margin: number): number {
    return Math.max(0, viewportHeight - size - margin * 2);
}

/** Координата top (px) для доли ratio */
export function topFromRatio(
    ratio: number,
    viewportHeight: number,
    size: number,
    margin = DOCK_MARGIN_PX,
): number {
    return margin + clamp(ratio, 0, 1) * verticalRange(viewportHeight, size, margin);
}

/** Доля ratio для координаты top (px); экран ниже кнопки — прижимаем книзу */
export function ratioFromTop(
    top: number,
    viewportHeight: number,
    size: number,
    margin = DOCK_MARGIN_PX,
): number {
    const range = verticalRange(viewportHeight, size, margin);
    if (range === 0) return 1;
    return clamp((top - margin) / range, 0, 1);
}

/** Куда «прилипнет» кнопка, отпущенная в точке rect */
export function resolveDock(
    rect: DockRect,
    viewport: DockViewport,
    margin = DOCK_MARGIN_PX,
): DockPosition {
    return {
        side: dockSideFor(rect.left + rect.width / 2, viewport.width),
        ratio: ratioFromTop(rect.top, viewport.height, rect.height, margin),
    };
}

/** Позиция во время перетаскивания: кнопка не выходит за края экрана */
export function clampDragRect(rect: DockRect, viewport: DockViewport): DockRect {
    return {
        ...rect,
        left: clamp(rect.left, 0, Math.max(0, viewport.width - rect.width)),
        top: clamp(rect.top, 0, Math.max(0, viewport.height - rect.height)),
    };
}

/** Сдвиг с клавиатуры: Shift + ←/→ — сторона, Shift + ↑/↓ — высота. null — не наша клавиша */
export function dockFromKey(dock: DockPosition, key: string): DockPosition | null {
    switch (key) {
        case 'ArrowLeft':
            return { ...dock, side: 'left' };
        case 'ArrowRight':
            return { ...dock, side: 'right' };
        case 'ArrowUp':
            return { ...dock, ratio: clamp(dock.ratio - DOCK_KEYBOARD_STEP, 0, 1) };
        case 'ArrowDown':
            return { ...dock, ratio: clamp(dock.ratio + DOCK_KEYBOARD_STEP, 0, 1) };
        default:
            return null;
    }
}

export function isSameDock(a: DockPosition, b: DockPosition): boolean {
    return a.side === b.side && Math.abs(a.ratio - b.ratio) < 1e-6;
}

/** Разбор сохранённого значения (localStorage): мусор — null */
export function parseDock(raw: unknown): DockPosition | null {
    if (typeof raw !== 'object' || raw === null) return null;
    const { side, ratio } = raw as Record<string, unknown>;
    if (side !== 'left' && side !== 'right') return null;
    if (typeof ratio !== 'number' || !Number.isFinite(ratio)) return null;
    return { side, ratio: clamp(ratio, 0, 1) };
}
