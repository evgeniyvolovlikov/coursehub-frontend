import { isPlatformBrowser } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    PLATFORM_ID,
    effect,
    inject,
    input,
    model,
    untracked,
    viewChild,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { focusFirst, trapTabKey } from '../../utils/lib/focus';
import { injectOverlay } from '../../utils/lib/inject-overlay';
import { ButtonComponent } from '../button';
import { IconComponent } from '../icon';

export type DrawerCloseBtnPosition = 'left' | 'right';
/** С какой стороны экрана выезжает панель */
export type DrawerSide = 'left' | 'right';

@Component({
    selector: 'app-drawer',
    standalone: true,
    imports: [ButtonComponent, IconComponent, TranslocoPipe],
    templateUrl: './drawer.component.html',
    styleUrl: './drawer.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        '(document:keydown.escape)': 'onEscape()',
        '(keydown.tab)': 'trapFocus($event)',
    },
})
export class DrawerComponent {
    readonly isOpen = model(false);
    readonly side = input<DrawerSide>('right');
    readonly closeBtnPosition = input<DrawerCloseBtnPosition>('right');
    readonly showCloseBtn = input(true);
    /** null — общее «Панель» на языке интерфейса */
    readonly ariaLabel = input<string | null>(null);

    private readonly panelRef = viewChild.required<ElementRef<HTMLElement>>('panelRef');
    private readonly overlay = injectOverlay();
    /** На сервере (SSR, пререндер) нет ни фокуса, ни requestAnimationFrame */
    private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    private isDestroyed = false;

    constructor() {
        effect(() => {
            const open = this.isOpen();

            untracked(() => {
                this.overlay.sync(open);
                if (open) {
                    this.focusPanel();
                }
            });
        });

        inject(DestroyRef).onDestroy(() => {
            this.isDestroyed = true;
        });
    }

    protected close(): void {
        this.isOpen.set(false);
    }

    protected onEscape(): void {
        if (this.isOpen() && this.overlay.isTop()) {
            this.close();
        }
    }

    protected onOverlayClick(event: MouseEvent): void {
        if (event.target === event.currentTarget) {
            this.close();
        }
    }

    protected trapFocus(event: Event): void {
        if (this.isOpen()) {
            trapTabKey(event as KeyboardEvent, this.panelRef().nativeElement);
        }
    }

    private focusPanel(): void {
        // Панель может открыться уже при рендере на сервере (?ref=… в адресе справочника)
        if (!this.isBrowser) return;
        requestAnimationFrame(() => {
            if (this.isDestroyed || !this.isOpen()) {
                return;
            }
            focusFirst(this.panelRef().nativeElement);
        });
    }
}
