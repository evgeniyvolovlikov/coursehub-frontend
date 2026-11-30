import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CategoryEntity, SectionEntity } from '@shared/api/contracts';
import { ButtonComponent } from '@shared/ui/button';
import { ModalComponent } from '@shared/ui/modal';

/**
 * Список категорий с кнопками редактирования и удаления.
 * Название родительской секции выводится из переданного списка секций —
 * отдельных запросов нет. Решения (объект/id) уходят в родителя через outputs.
 */
@Component({
    selector: 'app-category-list',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ButtonComponent, ModalComponent, TranslocoPipe],
    templateUrl: './category-list.component.html',
    styleUrl: './category-list.component.scss',
})
export class CategoryListComponent {
    readonly categories = input.required<CategoryEntity[]>();
    /** Секции — для отображения названия родительской секции */
    readonly sections = input.required<SectionEntity[]>();
    readonly isMutating = input<boolean>(false);

    readonly addCategory = output<void>();
    readonly requestEdit = output<CategoryEntity>();
    readonly deleteCategory = output<string>();

    protected readonly deletingCategory = signal<CategoryEntity | null>(null);

    protected readonly sectionTitle = computed(() => {
        const titles = new Map(this.sections().map((section) => [section.id, section.title]));
        return (id: string): string => titles.get(id) ?? '—';
    });

    protected requestDeleteCategory(category: CategoryEntity): void {
        this.deletingCategory.set(category);
    }

    protected cancelDeleteCategory(): void {
        this.deletingCategory.set(null);
    }

    protected confirmDeleteCategory(): void {
        const target = this.deletingCategory();
        if (!target) return;

        this.deleteCategory.emit(target.id);
        this.cancelDeleteCategory();
    }
}
