import {
    ChangeDetectionStrategy,
    Component,
    DOCUMENT,
    ElementRef,
    Renderer2,
    effect,
    inject,
    input,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';
import { filter } from 'rxjs/operators';

import { uniqueId } from '../../utils/lib/unique-id';

const OPEN_ANIMATION: KeyframeAnimationOptions = {
    duration: 150,
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    fill: 'forwards',
};
const CLOSE_ANIMATION: KeyframeAnimationOptions = {
    duration: 100,
    easing: 'cubic-bezier(0.4, 0, 1, 1)',
    fill: 'forwards',
};
/** Смещение панели при появлении/скрытии, px */
const OPEN_OFFSET_PX = 8;
const CLOSE_OFFSET_PX = 4;
/** Зазор между триггером и панелью-листом на телефоне, px (как --unit-3 у обычной панели) */
const SHEET_GAP_PX = 12;
/** Половина ширины стрелки панели (border-width 9px в SCSS) */
const ARROW_HALF_WIDTH_PX = 9;

const FOCUSABLE_IN_PANEL = 'button, [role="button"], [role^="menuitem"], a[href], input';
/** Отмеченный пункт (menuitemradio/menuitemcheckbox) получает фокус первым */
const CHECKED_IN_PANEL = '[aria-checked="true"]';

/**
 * Изменено:
 *  - БЫЛО: id="dropdown-panel-1" у всех экземпляров → дубли id, aria-controls указывал
 *    на первую панель на странице. СТАЛО: panelId = uniqueId(...).
 *  - aria-expanded/aria-haspopup перенесены на триггер (role="button"): на обёртке
 *    скринридер их не связывал с элементом управления.
 *  - удалён неиспользуемый computed alignClass; магические числа анимации — в константы;
 *  - ariaLabel — input (переводится); фокус при открытии — на отмеченный пункт;
 *  - ширина панели — через CSS-переменную --dropdown-panel-min-width (компактные меню);
 *  - стрелка — через --dropdown-arrow-offset (триггер другого размера), mobileSheet —
 *    панель во всю ширину экрана на телефоне.
 */
@Component({
    selector: 'app-dropdown',
    imports: [TranslocoPipe],
    standalone: true,
    templateUrl: './dropdown.component.html',
    styleUrl: './dropdown.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownComponent {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly renderer = inject(Renderer2);
    private readonly document = inject(DOCUMENT);

    readonly align = input<'start' | 'end'>('end');
    readonly triggerOnHover = input<boolean>(false);
    /** Доступное имя панели: БЫЛО захардкожено «Меню» — не переводилось и не различало меню */
    readonly ariaLabel = input<string | null>(null);
    /**
     * На узком экране панель — во всю ширину с отступами по краям (для широких панелей,
     * например уведомлений). По умолчанию выкл.: у узких меню прежнее поведение.
     */
    readonly mobileSheet = input<boolean>(false);

    protected readonly panelId = uniqueId('dropdown-panel');
    protected readonly shouldRender = signal(false);
    protected readonly isOpen = signal(false);

    private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
    private readonly triggerRef = viewChild<ElementRef<HTMLElement>>('trigger');

    constructor() {
        inject(Router)
            .events.pipe(
                filter((event) => event instanceof NavigationStart),
                takeUntilDestroyed(),
            )
            .subscribe(() => this.close());

        // Монтирование/анимация панели
        effect((onCleanup) => {
            const open = this.isOpen();
            let rafId: number | null = null;

            untracked(() => {
                if (open) {
                    this.shouldRender.set(true);
                    rafId = requestAnimationFrame(() => this.animateOpen());
                } else if (this.shouldRender()) {
                    this.animateClose();
                }
            });

            onCleanup(() => {
                if (rafId !== null) cancelAnimationFrame(rafId);
            });
        });

        // Закрытие по клику снаружи и Escape — слушатели живут только пока панель открыта
        effect((onCleanup) => {
            if (!this.isOpen()) return;

            const unlistenClick = this.renderer.listen('document', 'click', (event: MouseEvent) => {
                if (!this.host.nativeElement.contains(event.target as Node)) this.close();
            });
            const unlistenEscape = this.renderer.listen(
                'document',
                'keydown',
                (event: KeyboardEvent) => {
                    if (event.key === 'Escape') this.close();
                },
            );

            onCleanup(() => {
                unlistenClick();
                unlistenEscape();
            });
        });

        /*
         * Панель-лист на телефоне — position: fixed, верх посчитан от триггера при открытии.
         * БЫЛО: при прокрутке страницы триггер уезжал вместе с шапкой, а панель оставалась
         * на месте экрана и «наезжала» на контент. СТАЛО: пока панель открыта, она
         * следует за триггером (пересчёт раз в кадр), как обычный выпадающий список.
         */
        effect((onCleanup) => {
            if (!this.isOpen() || !this.mobileSheet()) return;
            const view = this.document.defaultView;
            if (!view) return;

            let frame: number | null = null;
            const follow = (): void => {
                if (frame !== null) return;
                frame = view.requestAnimationFrame(() => {
                    frame = null;
                    const panel = this.panelRef()?.nativeElement;
                    if (panel) this.placeSheet(panel);
                });
            };
            const options: AddEventListenerOptions = { passive: true, capture: true };
            view.addEventListener('scroll', follow, options);
            view.addEventListener('resize', follow, options);

            onCleanup(() => {
                view.removeEventListener('scroll', follow, options);
                view.removeEventListener('resize', follow, options);
                if (frame !== null) view.cancelAnimationFrame(frame);
            });
        });
    }

    toggle(): void {
        this.isOpen.update((open) => !open);
    }

    open(): void {
        this.isOpen.set(true);
    }

    close(): void {
        this.isOpen.set(false);
    }

    private animateOpen(): void {
        const panel = this.panelRef()?.nativeElement;
        if (!panel) return;

        if (this.mobileSheet()) this.placeSheet(panel);

        panel.animate(
            [
                { opacity: 0, transform: `translateY(${OPEN_OFFSET_PX}px)` },
                { opacity: 1, transform: 'translateY(0)' },
            ],
            OPEN_ANIMATION,
        );
        const target =
            panel.querySelector<HTMLElement>(CHECKED_IN_PANEL) ??
            panel.querySelector<HTMLElement>(FOCUSABLE_IN_PANEL);
        target?.focus();
    }

    /**
     * На телефоне панель-лист — position: fixed от краёв окна: верх считаем от триггера,
     * а стрелку наводим на середину триггера. На широком экране (не fixed) — ничего.
     */
    private placeSheet(panel: HTMLElement): void {
        const trigger = this.triggerRef()?.nativeElement.getBoundingClientRect();
        if (!trigger) return;
        panel.style.setProperty(
            '--dropdown-sheet-top',
            `${Math.round(trigger.bottom) + SHEET_GAP_PX}px`,
        );
        if (getComputedStyle(panel).position !== 'fixed') {
            panel.style.removeProperty('--dropdown-arrow-offset');
            return;
        }
        const box = panel.getBoundingClientRect();
        const center = trigger.left + trigger.width / 2;
        const offset = this.align() === 'end' ? box.right - center : center - box.left;
        panel.style.setProperty(
            '--dropdown-arrow-offset',
            `${Math.round(offset - ARROW_HALF_WIDTH_PX)}px`,
        );
    }

    private animateClose(): void {
        const panel = this.panelRef()?.nativeElement;
        if (!panel) {
            this.shouldRender.set(false);
            return;
        }

        const animation = panel.animate(
            [
                { opacity: 1, transform: 'translateY(0)' },
                { opacity: 0, transform: `translateY(${CLOSE_OFFSET_PX}px)` },
            ],
            CLOSE_ANIMATION,
        );

        animation.onfinish = () => {
            this.shouldRender.set(false);
            this.triggerRef()?.nativeElement.focus();
        };
    }
}
