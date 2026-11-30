import { isPlatformBrowser } from '@angular/common';
import {
    DOCUMENT,
    DestroyRef,
    Directive,
    ElementRef,
    PLATFORM_ID,
    afterNextRender,
    effect,
    inject,
    input,
    output,
    signal,
} from '@angular/core';

import {
    DOCK_MARGIN_PX,
    type DockPosition,
    type DockRect,
    clampDragRect,
    dockFromKey,
    resolveDock,
    topFromRatio,
} from './dock-position';

/** Сдвиг указателя, после которого нажатие считается перетаскиванием, а не кликом, px */
const DRAG_THRESHOLD_PX = 6;

interface DragState {
    readonly pointerId: number;
    readonly startX: number;
    readonly startY: number;
    readonly origin: DockRect;
    moved: boolean;
    rect: DockRect;
}

/**
 * Плавающий элемент (position: fixed), который можно перетащить по всему экрану.
 * Отпущенный, он «прилипает» к ближайшему краю — левому или правому — на той же высоте.
 *
 * - Мышь, тач и перо — через Pointer Events с захватом указателя.
 * - Короткое нажатие остаётся кликом; клик сразу после перетаскивания гасится,
 *   чтобы отпускание кнопки не открывало то, что она открывает.
 * - Клавиатура: Shift + ←/→ — сторона, Shift + ↑/↓ — высота.
 * - Позиция — снаружи ([appDragDock]), изменения — в (dockChange): директива ничего
 *   не хранит, где запоминать выбор (localStorage, профиль) — решает потребитель.
 *
 * Ставить на обёртку (не на саму кнопку): обёртка двигается, кнопка внутри кликается.
 * Нужен CSS: position: fixed; touch-action: none (иначе тач-перетаскивание листает страницу).
 */
@Directive({
    selector: '[appDragDock]',
    standalone: true,
    host: {
        '[class.is-dragging]': 'dragging()',
        '[attr.data-dock-side]': 'dock().side',
        '(pointerdown)': 'onPointerDown($event)',
        '(pointermove)': 'onPointerMove($event)',
        '(pointerup)': 'onPointerUp($event)',
        '(pointercancel)': 'onPointerCancel()',
        '(keydown)': 'onKeydown($event)',
        '(window:resize)': 'applyDock()',
    },
})
export class DragDockDirective {
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly document = inject(DOCUMENT);
    private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    readonly dock = input.required<DockPosition>({ alias: 'appDragDock' });
    readonly dockChange = output<DockPosition>();

    protected readonly dragging = signal(false);

    private drag: DragState | null = null;
    /** Следующий клик — завершение перетаскивания, его не пропускаем к кнопке */
    private suppressClick = false;

    constructor() {
        if (!this.isBrowser) return;

        // До первого рендера размеры элемента неизвестны; дальше — при каждой смене позиции
        afterNextRender(() => this.applyDock());
        effect(() => {
            this.dock();
            if (!this.drag) this.applyDock();
        });

        // Фаза захвата на обёртке срабатывает раньше обработчиков кнопки внутри
        const guard = (event: Event): void => {
            if (!this.suppressClick) return;
            this.suppressClick = false;
            event.preventDefault();
            event.stopImmediatePropagation();
        };
        this.element.addEventListener('click', guard, { capture: true });
        inject(DestroyRef).onDestroy(() =>
            this.element.removeEventListener('click', guard, { capture: true }),
        );
    }

    /** Поставить элемент к краю из dock() */
    applyDock(): void {
        const view = this.document.defaultView;
        if (!view || this.drag) return;

        const { side, ratio } = this.dock();
        const style = this.element.style;
        style.top = `${topFromRatio(ratio, view.innerHeight, this.element.offsetHeight)}px`;
        style.bottom = 'auto';
        style.left = side === 'left' ? `${DOCK_MARGIN_PX}px` : 'auto';
        style.right = side === 'right' ? `${DOCK_MARGIN_PX}px` : 'auto';
    }

    protected onPointerDown(event: PointerEvent): void {
        // Только основная кнопка мыши; тач и перо приходят с button === 0.
        // Незавершённое перетаскивание (потерянный pointerup) новое нажатие перезаписывает
        if (event.button !== 0) return;

        const box = this.element.getBoundingClientRect();
        this.drag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            origin: { left: box.left, top: box.top, width: box.width, height: box.height },
            moved: false,
            rect: { left: box.left, top: box.top, width: box.width, height: box.height },
        };
    }

    protected onPointerMove(event: PointerEvent): void {
        const drag = this.drag;
        const view = this.document.defaultView;
        if (!drag || !view || event.pointerId !== drag.pointerId) return;

        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;

        if (!drag.moved) {
            drag.moved = true;
            this.dragging.set(true);
            /*
             * Захват — только когда это уже перетаскивание: без него быстрый рывок «уводит»
             * указатель с кнопки. Но не на pointerdown: захваченный pointerup приходит на
             * обёртку, и обычный клик ушёл бы ей, а не кнопке внутри — кнопка перестала бы
             * открывать справочник.
             */
            this.element.setPointerCapture?.(drag.pointerId);
        }
        event.preventDefault();

        drag.rect = clampDragRect(
            { ...drag.origin, left: drag.origin.left + dx, top: drag.origin.top + dy },
            { width: view.innerWidth, height: view.innerHeight },
        );
        const style = this.element.style;
        style.left = `${drag.rect.left}px`;
        style.top = `${drag.rect.top}px`;
        style.right = 'auto';
        style.bottom = 'auto';
    }

    protected onPointerUp(event: PointerEvent): void {
        const drag = this.drag;
        const view = this.document.defaultView;
        if (!drag || event.pointerId !== drag.pointerId) return;

        this.release(drag.pointerId);
        if (!drag.moved || !view) return;

        this.suppressClick = true;
        // Клик после pointerup приходит сразу; если его не было (тач со сдвигом) —
        // флаг снимается в следующем кадре и не съедает настоящий следующий клик
        view.setTimeout(() => (this.suppressClick = false), 0);

        const next = resolveDock(drag.rect, { width: view.innerWidth, height: view.innerHeight });
        this.dockChange.emit(next);
        // Потребитель мог и не поменять позицию (то же место) — встаём к краю сами
        this.applyDock();
    }

    protected onPointerCancel(): void {
        const drag = this.drag;
        if (!drag) return;
        this.release(drag.pointerId);
        this.applyDock();
    }

    protected onKeydown(event: KeyboardEvent): void {
        if (!event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
        const next = dockFromKey(this.dock(), event.key);
        if (!next) return;
        event.preventDefault();
        this.dockChange.emit(next);
    }

    private release(pointerId: number): void {
        if (this.element.hasPointerCapture?.(pointerId)) {
            this.element.releasePointerCapture(pointerId);
        }
        this.drag = null;
        this.dragging.set(false);
    }
}
