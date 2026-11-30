import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    input,
    output,
    signal,
} from '@angular/core';

import {
    CategoryEntity,
    CreateCategoryDto,
    SectionEntity,
    UpdateCategoryDto,
} from '@shared/api/contracts';

import { CategoryFormModalComponent } from '../category-form/category-form.component';
import { CategoryListComponent } from '../category-list/category-list.component';

/**
 * Координатор: связывает список категорий и модалку с формой.
 * Вся сетевая логика — в фиче (article-navigation-management) через outputs.
 * Локальное состояние — только isModalOpen. Публичный метод openCreateModal
 * нужен фиче для кнопки «Создать категорию» в шапке страницы.
 */
@Component({
    selector: 'app-category-manager',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CategoryListComponent, CategoryFormModalComponent],
    templateUrl: './category-manager.component.html',
    styleUrl: './category-manager.component.scss',
})
export class CategoryManagerComponent {
    // ─── Inputs (проброс из фичи) ─────────────────

    readonly categories = input.required<CategoryEntity[]>();
    /** Секции для селекта в модалке */
    readonly sections = input.required<SectionEntity[]>();
    readonly categoryToEdit = input<CategoryEntity | null>(null);
    readonly isMutating = input<boolean>(false);
    /** Ошибка последней операции из стора: модалка остаётся открытой, если сохранение не удалось */
    readonly error = input<string | null>(null);

    // ─── Outputs (проброс в фичу) ─────────────────

    readonly createCategory = output<CreateCategoryDto>();
    readonly updateCategory = output<{ id: string; dto: UpdateCategoryDto }>();
    readonly deleteCategory = output<string>();
    readonly requestEdit = output<CategoryEntity>();
    readonly cancelEdit = output<void>();

    constructor() {
        effect(() => {
            const category = this.categoryToEdit();
            if (category) {
                this.isModalOpen.set(true);
            }
        });
    }

    // ─── Local state ───────────────────────────────

    protected readonly isModalOpen = signal(false);

    /** Порядковый номер для новой категории: max(orderIndex) + 1 */
    protected readonly nextOrder = computed(
        () =>
            this.categories().reduce((max, category) => Math.max(max, category.orderIndex), 0) + 1,
    );

    // ─── Handlers ──────────────────────────────────

    /** Публичный: фича вызывает через template reference */
    openCreateModal(): void {
        this.isModalOpen.set(true);
    }

    protected onModalOpenChange(open: boolean): void {
        if (this.isModalOpen() === open) return; // защита от цикла

        this.isModalOpen.set(open);

        if (!open) {
            this.cancelEdit.emit();
        }
    }
}
