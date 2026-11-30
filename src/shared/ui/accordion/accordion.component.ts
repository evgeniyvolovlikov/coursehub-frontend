import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    afterNextRender,
    effect,
    inject,
    model,
    viewChild,
} from '@angular/core';

import { uniqueId } from '../../utils/lib/unique-id';

@Component({
    selector: 'app-accordion',
    standalone: true,
    templateUrl: './accordion.component.html',
    styleUrl: './accordion.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordionComponent {
    readonly isOpen = model<boolean>(false);

    /** Уникальный id региона для связки aria-controls ↔ id */
    protected readonly contentId = uniqueId('accordion-content');

    private readonly contentRef = viewChild<ElementRef<HTMLDivElement>>('contentRef');
    // Не required: component-effect может выполниться до разрешения view-запроса

    constructor() {
        const destroyRef = inject(DestroyRef);

        // ResizeObserver только в браузере и только после рендера
        afterNextRender(() => {
            const el = this.contentRef()?.nativeElement;
            if (!el) return;
            const observer = new ResizeObserver(() => this.syncHeight());
            observer.observe(el);
            destroyRef.onDestroy(() => observer.disconnect());
        });

        effect(() => {
            this.isOpen();
            this.syncHeight();
        });
    }

    toggle(): void {
        this.isOpen.update((open) => !open);
    }

    private syncHeight(): void {
        const el = this.contentRef()?.nativeElement;
        if (!el) return;
        el.style.setProperty(
            '--accordion-content-height',
            this.isOpen() ? `${el.scrollHeight}px` : '0px',
        );
    }
}
