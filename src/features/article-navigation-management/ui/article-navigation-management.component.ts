import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    effect,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TranslocoPipe } from '@jsverse/transloco';

import {
    CategoryManagerComponent,
    NavigationStore,
    SectionManagerComponent,
} from '@entities/navigation';

import { getErrorMessage } from '@shared/api/api-error';
import {
    CategoryEntity,
    CreateCategoryDto,
    CreateSectionDto,
    SectionEntity,
    UpdateCategoryDto,
    UpdateSectionDto,
} from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
// import { ButtonComponent } from '@shared/ui/button';
import { ToastStore } from '@shared/ui/toast';

/**
 * Страница управления навигацией: секции и категории.
 * Единственный источник данных — NavigationStore (root-синглтон, общий
 * с публичными страницами чтения). Сетевая логика и тосты — здесь;
 * manager-компоненты отвечают только за координацию списка и модалок.
 */
@Component({
    selector: 'app-article-navigation-management',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './article-navigation-management.component.html',
    styleUrl: './article-navigation-management.component.scss',
    imports: [
        SectionManagerComponent,
        CategoryManagerComponent,
        // ButtonComponent,
        TranslocoPipe,
    ],
})
export class ArticleNavigationManagementComponent {
    private readonly translate = injectTranslate();
    private readonly destroyRef = inject(DestroyRef);
    private readonly toastStore = inject(ToastStore);
    private readonly navigationStore = inject(NavigationStore);

    /** Template references из HTML: нужны для кнопок «Создать» в шапке */
    private readonly sectionManagerRef =
        viewChild.required<SectionManagerComponent>('sectionManager');
    private readonly categoryManagerRef =
        viewChild.required<CategoryManagerComponent>('categoryManager');

    /** Алиасы: HTML не меняет привязок sectionStore/categoryStore */
    protected readonly sectionStore = this.navigationStore;
    protected readonly categoryStore = this.navigationStore;

    /** Выбранная секция: null — ничего не выбрано */
    protected readonly selectedSectionId = signal<string | null>(null);

    protected selectSection(id: string): void {
        this.selectedSectionId.set(id);
    }

    /** Секция в модалке: null — создание, объект — редактирование */
    protected readonly editingSection = signal<SectionEntity | null>(null);
    /** Категория в модалке: null — создание, объект — редактирование */
    protected readonly editingCategory = signal<CategoryEntity | null>(null);

    /** Категории, отфильтрованные по выбранной секции: null — показываем все */
    protected readonly filteredCategories = computed(() => {
        const selectedId = this.selectedSectionId();
        const all = this.categoryStore.categoriesAdmin();
        return selectedId ? all.filter((c) => c.sectionId === selectedId) : all;
    });

    constructor() {
        this.navigationStore.load();

        effect(() => {
            const sections = this.sectionStore.sectionsAdmin();
            const current = this.selectedSectionId();
            const first = sections[0];

            if (first && (!current || !sections.some((s) => s.id === current))) {
                this.selectedSectionId.set(first.id);
            }
        });
    }

    // ─── Открытие модалок создания ───────────────

    protected handleOpenCreateSection(): void {
        this.navigationStore.clearMutationError();
        this.editingSection.set(null);
        this.sectionManagerRef().openCreateModal();
    }

    protected handleOpenCreateCategory(): void {
        this.navigationStore.clearMutationError();
        this.editingCategory.set(null);
        this.categoryManagerRef().openCreateModal();
    }

    // ─── Секции ─────────────────────────────────

    protected handleRequestEditSection(section: SectionEntity): void {
        this.navigationStore.clearMutationError();
        this.editingSection.set(section);
    }

    protected handleCancelEditSection(): void {
        this.editingSection.set(null);
    }

    protected handleCreateSection(dto: CreateSectionDto): void {
        this.navigationStore
            .createSection(dto)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () =>
                    this.toastStore.success(this.translate('navAdmin.toast.sectionCreated')),
                error: (err: unknown) => this.toastStore.error(this.errorText(err)),
            });
    }

    protected handleUpdateSection(payload: { id: string; dto: UpdateSectionDto }): void {
        this.navigationStore
            .updateSection(payload.id, payload.dto)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () =>
                    this.toastStore.success(this.translate('navAdmin.toast.sectionUpdated')),
                error: (err: unknown) => this.toastStore.error(this.errorText(err)),
            });
    }

    protected handleDeleteSection(sectionId: string): void {
        this.navigationStore
            .deleteSection(sectionId)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () =>
                    this.toastStore.success(this.translate('navAdmin.toast.sectionDeleted')),
                error: (err: unknown) => this.toastStore.error(this.errorText(err)),
            });
    }

    // ─── Категории ───────────────────────────────

    protected handleRequestEditCategory(category: CategoryEntity): void {
        this.navigationStore.clearMutationError();
        this.editingCategory.set(category);
    }

    protected handleCancelEditCategory(): void {
        this.editingCategory.set(null);
    }

    protected handleCreateCategory(dto: CreateCategoryDto): void {
        this.navigationStore
            .createCategory(dto)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () =>
                    this.toastStore.success(this.translate('navAdmin.toast.categoryCreated')),
                error: (err: unknown) => this.toastStore.error(this.errorText(err)),
            });
    }

    protected handleUpdateCategory(payload: { id: string; dto: UpdateCategoryDto }): void {
        this.navigationStore
            .updateCategory(payload.id, payload.dto)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () =>
                    this.toastStore.success(this.translate('navAdmin.toast.categoryUpdated')),
                error: (err: unknown) => this.toastStore.error(this.errorText(err)),
            });
    }

    protected handleDeleteCategory(categoryId: string): void {
        this.navigationStore
            .deleteCategory(categoryId)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () =>
                    this.toastStore.success(this.translate('navAdmin.toast.categoryDeleted')),
                error: (err: unknown) => this.toastStore.error(this.errorText(err)),
            });
    }

    /** Текст ошибки API для тоста; запасной — если ошибка пришла не от сервера */
    private errorText(err: unknown): string {
        return getErrorMessage(err, this.translate('navAdmin.errors.generic'));
    }
}
