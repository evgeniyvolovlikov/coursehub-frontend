import { describe, expect, it } from 'vitest';

import {
    DEFAULT_DOCK,
    clampDragRect,
    dockFromKey,
    dockSideFor,
    isSameDock,
    parseDock,
    ratioFromTop,
    resolveDock,
    topFromRatio,
} from './dock-position';

const VIEWPORT = { width: 1000, height: 800 };
const SIZE = 56;
const MARGIN = 16;
/** Диапазон top: от 16 до 800 - 56 - 16 = 728 */
const RANGE = VIEWPORT.height - SIZE - MARGIN * 2;

describe('dock-position', () => {
    it('сторона — по центру кнопки относительно середины экрана', () => {
        expect(dockSideFor(100, 1000)).toBe('left');
        expect(dockSideFor(499, 1000)).toBe('left');
        expect(dockSideFor(500, 1000)).toBe('right');
        expect(dockSideFor(990, 1000)).toBe('right');
    });

    it('top ↔ ratio: края диапазона и середина', () => {
        expect(topFromRatio(0, VIEWPORT.height, SIZE, MARGIN)).toBe(MARGIN);
        expect(topFromRatio(1, VIEWPORT.height, SIZE, MARGIN)).toBe(MARGIN + RANGE);
        expect(ratioFromTop(MARGIN + RANGE / 2, VIEWPORT.height, SIZE, MARGIN)).toBeCloseTo(0.5);
    });

    it('ratio за пределами 0…1 и top за краями экрана ограничиваются', () => {
        expect(topFromRatio(5, VIEWPORT.height, SIZE, MARGIN)).toBe(MARGIN + RANGE);
        expect(topFromRatio(-1, VIEWPORT.height, SIZE, MARGIN)).toBe(MARGIN);
        expect(ratioFromTop(-200, VIEWPORT.height, SIZE, MARGIN)).toBe(0);
        expect(ratioFromTop(5000, VIEWPORT.height, SIZE, MARGIN)).toBe(1);
    });

    it('экран ниже кнопки — без деления на ноль, кнопка прижата', () => {
        expect(ratioFromTop(10, 40, SIZE, MARGIN)).toBe(1);
        expect(topFromRatio(0.5, 40, SIZE, MARGIN)).toBe(MARGIN);
    });

    it('ratio сохраняет положение при смене высоты экрана (поворот телефона)', () => {
        const ratio = ratioFromTop(MARGIN + RANGE / 4, VIEWPORT.height, SIZE, MARGIN);
        const portraitTop = topFromRatio(ratio, 1600, SIZE, MARGIN);

        expect(portraitTop).toBeCloseTo(MARGIN + (1600 - SIZE - MARGIN * 2) / 4);
    });

    it('resolveDock: отпустили слева вверху / справа внизу', () => {
        expect(
            resolveDock({ left: 120, top: MARGIN, width: SIZE, height: SIZE }, VIEWPORT, MARGIN),
        ).toEqual({ side: 'left', ratio: 0 });
        expect(
            resolveDock({ left: 800, top: 728, width: SIZE, height: SIZE }, VIEWPORT, MARGIN),
        ).toEqual({ side: 'right', ratio: 1 });
    });

    it('во время перетаскивания кнопка не уходит за края', () => {
        expect(
            clampDragRect({ left: -50, top: 2000, width: SIZE, height: SIZE }, VIEWPORT),
        ).toEqual({ left: 0, top: VIEWPORT.height - SIZE, width: SIZE, height: SIZE });
    });

    it('клавиатура: Shift + ←/→ — сторона, ↑/↓ — высота с шагом 0.1, прочие — null', () => {
        const dock = { side: 'right', ratio: 0.5 } as const;

        expect(dockFromKey(dock, 'ArrowLeft')).toEqual({ side: 'left', ratio: 0.5 });
        expect(dockFromKey(dock, 'ArrowRight')).toEqual(dock);
        expect(dockFromKey(dock, 'ArrowUp')?.ratio).toBeCloseTo(0.4);
        expect(dockFromKey({ side: 'left', ratio: 1 }, 'ArrowDown')).toEqual({
            side: 'left',
            ratio: 1,
        });
        expect(dockFromKey(dock, 'Enter')).toBeNull();
    });

    it('isSameDock', () => {
        expect(isSameDock(DEFAULT_DOCK, { side: 'right', ratio: 1 })).toBe(true);
        expect(isSameDock(DEFAULT_DOCK, { side: 'left', ratio: 1 })).toBe(false);
        expect(isSameDock(DEFAULT_DOCK, { side: 'right', ratio: 0.9 })).toBe(false);
    });

    it('parseDock: валидное значение, ограничение ratio, мусор → null', () => {
        expect(parseDock({ side: 'left', ratio: 0.3 })).toEqual({ side: 'left', ratio: 0.3 });
        expect(parseDock({ side: 'right', ratio: 7 })).toEqual({ side: 'right', ratio: 1 });
        expect(parseDock({ side: 'top', ratio: 0.3 })).toBeNull();
        expect(parseDock({ side: 'left', ratio: Number.NaN })).toBeNull();
        expect(parseDock({ side: 'left' })).toBeNull();
        expect(parseDock('left')).toBeNull();
        expect(parseDock(null)).toBeNull();
    });
});
