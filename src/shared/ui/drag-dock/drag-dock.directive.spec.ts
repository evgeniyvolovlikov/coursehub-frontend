import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { host, keydown, query, settle } from '../../../testing/ui';
import { DEFAULT_DOCK, DOCK_MARGIN_PX, type DockPosition } from './dock-position';
import { DragDockDirective } from './drag-dock.directive';

@Component({
    selector: 'app-drag-dock-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DragDockDirective],
    template: `
        <div
            class="dock"
            [appDragDock]="dock()"
            (dockChange)="onChange($event)"
        >
            <button
                class="fab"
                type="button"
                (click)="clicks.set(clicks() + 1)"
            >
                A-Z
            </button>
        </div>
    `,
})
class DragDockTestHostComponent {
    readonly dock = signal<DockPosition>(DEFAULT_DOCK);
    readonly clicks = signal(0);
    readonly changes: DockPosition[] = [];

    onChange(dock: DockPosition): void {
        this.changes.push(dock);
        this.dock.set(dock);
    }
}

const SIZE = 56;
/** Окно jsdom по умолчанию: 1024 × 768 */
const view = document.defaultView as Window;

/**
 * jsdom не считает раскладку: размер и положение кнопки задаём сами. Положение
 * берётся из inline-стилей, которые ставит директива (как в браузере).
 */
function stubLayout(element: HTMLElement): void {
    Object.defineProperty(element, 'offsetHeight', { value: SIZE, configurable: true });
    vi.spyOn(element, 'getBoundingClientRect').mockImplementation(() => {
        const left =
            element.style.left && element.style.left !== 'auto'
                ? parseFloat(element.style.left)
                : view.innerWidth - DOCK_MARGIN_PX - SIZE;
        const top = parseFloat(element.style.top) || 0;
        return { left, top, width: SIZE, height: SIZE } as DOMRect;
    });
}

/** Pointer-событие: в jsdom нет PointerEvent — MouseEvent с нужным типом и pointerId */
function pointer(target: Element, type: string, x: number, y: number): void {
    const event = new MouseEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
}

describe('DragDockDirective', () => {
    let fixture: ComponentFixture<DragDockTestHostComponent>;

    const dockEl = (): HTMLElement => query(host(fixture), '.dock');
    const fab = (): HTMLButtonElement => query<HTMLButtonElement>(host(fixture), '.fab');

    beforeEach(async () => {
        fixture = TestBed.createComponent(DragDockTestHostComponent);
        stubLayout(query(host(fixture), '.dock'));
        await settle(fixture);
    });

    afterEach(() => {
        fixture.destroy();
    });

    it('ставит элемент к краю из позиции: справа внизу с отступом', () => {
        const style = dockEl().style;

        expect(style.right).toBe(`${DOCK_MARGIN_PX}px`);
        expect(style.left).toBe('auto');
        expect(style.top).toBe(`${view.innerHeight - SIZE - DOCK_MARGIN_PX}px`);
        expect(dockEl().getAttribute('data-dock-side')).toBe('right');
    });

    it('смена позиции снаружи переставляет элемент', async () => {
        fixture.componentInstance.dock.set({ side: 'left', ratio: 0 });
        await settle(fixture);

        expect(dockEl().style.left).toBe(`${DOCK_MARGIN_PX}px`);
        expect(dockEl().style.right).toBe('auto');
        expect(dockEl().style.top).toBe(`${DOCK_MARGIN_PX}px`);
    });

    it('короткое нажатие без сдвига — обычный клик по кнопке', async () => {
        pointer(fab(), 'pointerdown', 980, 700);
        pointer(fab(), 'pointermove', 982, 701);
        pointer(fab(), 'pointerup', 982, 701);
        fab().click();
        await settle(fixture);

        expect(fixture.componentInstance.clicks()).toBe(1);
        expect(fixture.componentInstance.changes).toEqual([]);
    });

    it('перетаскивание влево вверх: элемент следует за указателем, потом прилипает слева', async () => {
        pointer(fab(), 'pointerdown', 980, 700);
        pointer(dockEl(), 'pointermove', 400, 300);
        await settle(fixture);

        expect(dockEl().classList).toContain('is-dragging');
        expect(dockEl().style.right).toBe('auto');

        pointer(dockEl(), 'pointermove', 100, 50);
        pointer(dockEl(), 'pointerup', 100, 50);
        await settle(fixture);

        const [change] = fixture.componentInstance.changes;
        expect(change?.side).toBe('left');
        expect(change?.ratio).toBeLessThan(0.1);
        expect(dockEl().classList).not.toContain('is-dragging');
        expect(dockEl().style.left).toBe(`${DOCK_MARGIN_PX}px`);
    });

    it('клик, пришедший сразу после перетаскивания, кнопку не нажимает', async () => {
        pointer(fab(), 'pointerdown', 980, 700);
        pointer(dockEl(), 'pointermove', 300, 400);
        pointer(dockEl(), 'pointerup', 300, 400);
        fab().click();
        await settle(fixture);

        expect(fixture.componentInstance.clicks()).toBe(0);
        expect(fixture.componentInstance.changes).toHaveLength(1);
    });

    it('следующий настоящий клик после перетаскивания работает', async () => {
        pointer(fab(), 'pointerdown', 980, 700);
        pointer(dockEl(), 'pointermove', 300, 400);
        pointer(dockEl(), 'pointerup', 300, 400);
        // Тач со сдвигом: клика после перетаскивания не было — флаг снимается сам
        await new Promise((resolve) => setTimeout(resolve, 0));

        fab().click();
        await settle(fixture);

        expect(fixture.componentInstance.clicks()).toBe(1);
    });

    it('отпустили в правой половине — остаётся справа, меняется высота', async () => {
        pointer(fab(), 'pointerdown', 980, 700);
        pointer(dockEl(), 'pointermove', 900, 200);
        pointer(dockEl(), 'pointerup', 900, 200);
        await settle(fixture);

        const [change] = fixture.componentInstance.changes;
        expect(change?.side).toBe('right');
        expect(change?.ratio).toBeLessThan(1);
    });

    it('pointercancel возвращает элемент на место без изменения позиции', async () => {
        pointer(fab(), 'pointerdown', 980, 700);
        pointer(dockEl(), 'pointermove', 300, 300);
        dockEl().dispatchEvent(new MouseEvent('pointercancel', { bubbles: true }));
        await settle(fixture);

        expect(fixture.componentInstance.changes).toEqual([]);
        expect(dockEl().style.right).toBe(`${DOCK_MARGIN_PX}px`);
        expect(dockEl().classList).not.toContain('is-dragging');
    });

    it('правая кнопка мыши перетаскивание не начинает', async () => {
        const down = new MouseEvent('pointerdown', {
            clientX: 980,
            clientY: 700,
            button: 2,
            bubbles: true,
        });
        fab().dispatchEvent(down);
        pointer(dockEl(), 'pointermove', 100, 100);
        pointer(dockEl(), 'pointerup', 100, 100);
        await settle(fixture);

        expect(fixture.componentInstance.changes).toEqual([]);
    });

    it('клавиатура: Shift + ← переносит влево, Shift + ↑ поднимает; без Shift — ничего', async () => {
        keydown(fab(), 'ArrowLeft');
        await settle(fixture);
        expect(fixture.componentInstance.changes).toEqual([]);

        const event = keydown(fab(), 'ArrowLeft', { shiftKey: true });
        await settle(fixture);
        expect(event.defaultPrevented).toBe(true);
        expect(fixture.componentInstance.dock()).toEqual({ side: 'left', ratio: 1 });
        expect(dockEl().style.left).toBe(`${DOCK_MARGIN_PX}px`);

        keydown(fab(), 'ArrowUp', { shiftKey: true });
        await settle(fixture);
        expect(fixture.componentInstance.dock().ratio).toBeCloseTo(0.9);
    });
});
