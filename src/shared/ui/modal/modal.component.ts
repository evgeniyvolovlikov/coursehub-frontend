import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    booleanAttribute,
    computed,
    effect,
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

export type ModalSize = 'xs' | 's' | 'm' | 'l' | 'xl';

@Component({
    selector: 'app-modal',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './modal.component.html',
    styleUrl: './modal.component.scss',
    imports: [IconComponent, ButtonComponent, TranslocoPipe],
    host: {
        '(window:keydown.escape)': 'onEscape()',
    },
})
export class ModalComponent {
    readonly isOpen = model<boolean>(false);
    readonly size = input<ModalSize>('m');
    /** null — общее «Диалог» на языке интерфейса */
    readonly ariaLabel = input<string | null>(null);
    readonly closeOnBackdropClick = input(true, { transform: booleanAttribute });

    protected readonly panelClass = computed(() => `modal-panel modal-panel--size-${this.size()}`);

    private readonly overlay = injectOverlay();
    private readonly panelRef = viewChild<ElementRef<HTMLDivElement>>('panel');

    constructor() {
        effect(() => {
            const isOpen = this.isOpen();
            untracked(() => this.overlay.sync(isOpen));
        });

        // Фокус на панель: effect срабатывает после монтажа панели (viewChild — сигнал),
        // повторные прогоны возможны только при монтировании/размонтировании панели
        effect(() => {
            const panel = this.panelRef()?.nativeElement;
            const isOpen = this.isOpen();

            if (panel && isOpen) {
                untracked(() => focusFirst(panel));
            }
        });
    }

    /** Блокировку скролла и стек снимает overlay.sync() — ровно один раз на закрытие */
    protected close(): void {
        this.isOpen.set(false);
    }

    protected onEscape(): void {
        if (!this.isOpen() || !this.overlay.isTop()) {
            return;
        }
        this.close();
    }

    protected onBackdropClick(): void {
        if (this.closeOnBackdropClick()) {
            this.close();
        }
    }

    protected onPanelKeydown(event: KeyboardEvent): void {
        if (event.key !== 'Tab') {
            return;
        }
        event.stopPropagation();

        const panel = this.panelRef()?.nativeElement;
        if (panel) {
            trapTabKey(event, panel);
        }
    }
}
