import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    computed,
    input,
    model,
    viewChildren,
} from '@angular/core';

import { uniqueId } from '../../utils/lib/unique-id';

export interface TabItem<T extends string = string> {
    readonly id: T;
    readonly label: string;
    /** Вторая строка под названием: «модули 00–04» */
    readonly hint?: string;
}

/**
 * Табы по паттерну WAI-ARIA Tabs (автоматическая активация):
 * ←/→ переключают вкладку, Home/End — первая/последняя, в tab-последовательности
 * только активная вкладка (roving tabindex).
 *
 * Компонент рисует только tablist. Панель — у потребителя, связка через tabId/panelId:
 *   <app-tabs #tabs [items]="items" [(value)]="active" ariaLabel="…" />
 *   <div role="tabpanel" [id]="tabs.panelId(active())" [attr.aria-labelledby]="tabs.tabId(active())" tabindex="0">
 */
@Component({
    selector: 'app-tabs',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './tabs.component.html',
    styleUrl: './tabs.component.scss',
})
export class TabsComponent<T extends string = string> {
    readonly items = input.required<readonly TabItem<T>[]>();
    readonly value = model.required<T>();
    readonly ariaLabel = input.required<string>();

    private readonly prefix = uniqueId('tabs');
    private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

    protected readonly activeIndex = computed(() =>
        Math.max(
            0,
            this.items().findIndex((item) => item.id === this.value()),
        ),
    );

    tabId(id: T): string {
        return `${this.prefix}-tab-${id}`;
    }

    panelId(id: T): string {
        return `${this.prefix}-panel-${id}`;
    }

    protected select(id: T): void {
        this.value.set(id);
    }

    protected onKeydown(event: KeyboardEvent): void {
        const count = this.items().length;
        const current = this.activeIndex();
        const keyToIndex: Partial<Record<string, number>> = {
            ArrowRight: (current + 1) % count,
            ArrowLeft: (current - 1 + count) % count,
            Home: 0,
            End: count - 1,
        };
        const next = keyToIndex[event.key];
        const item = next === undefined ? undefined : this.items()[next];

        if (next === undefined || !item) return;

        event.preventDefault();
        this.select(item.id);
        this.tabButtons()[next]?.nativeElement.focus();
    }
}
