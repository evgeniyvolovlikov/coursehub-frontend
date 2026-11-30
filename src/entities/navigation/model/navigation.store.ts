import { Injectable, computed, inject, signal } from '@angular/core';

import { Observable, tap } from 'rxjs';

import { getErrorMessage } from '@shared/api/api-error';
import {
    CategoryEntity,
    CreateCategoryDto,
    CreateSectionDto,
    NavigationSection,
    SectionEntity,
    UpdateCategoryDto,
    UpdateSectionDto,
} from '@shared/api/contracts';
import { createLatestRequest, createMutationState } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { ArticleNavigationApiService } from '../api/article-navigation-api.service';

/**
 * Единый стор навигации: дерево для страниц чтения + ADMIN-мутации.
 * Root-синглтон: после любой мутации дерево перезагружается — все потребители
 * (глоссарий, селект категории в редакторе статьи, админка) видят изменения.
 */
@Injectable({ providedIn: 'root' })
export class NavigationStore {
    private readonly translate = injectTranslate();
    private readonly navigationApi = inject(ArticleNavigationApiService);

    private readonly treeState = signal<NavigationSection[]>([]);
    private readonly loadedState = signal(false);
    private readonly treeErrorState = signal<string | null>(null);

    /** Последний запрос дерева побеждает: refresh во время load не даст гонки ответов */
    private readonly treeRequest = createLatestRequest();
    private readonly mutation = createMutationState();

    readonly tree = this.treeState.asReadonly();
    readonly isLoading = this.treeRequest.loading;
    readonly isMutating = this.mutation.pending;
    readonly treeError = this.treeErrorState.asReadonly();
    readonly mutationError = this.mutation.error;

    /** Плоский список секций для админки; orderIndex — фолбэк на порядок сервера */
    readonly sectionsAdmin = computed<SectionEntity[]>(() =>
        this.treeState().map((section, index) => ({
            id: section.id,
            title: section.title,
            orderIndex: section.orderIndex ?? index + 1,
        })),
    );

    /** Плоский список категорий; sectionId восстанавливается из родителя */
    readonly categoriesAdmin = computed<CategoryEntity[]>(() =>
        this.treeState().flatMap((section) =>
            section.items.map((category, index) => ({
                id: category.id,
                title: category.title,
                orderIndex: category.orderIndex ?? index + 1,
                sectionId: section.id,
            })),
        ),
    );

    clearMutationError(): void {
        this.mutation.clearError();
    }

    /** Идемпотентно: повторные вызовы из разных компонентов не дублируют запрос */
    load(): void {
        if (this.loadedState() || this.isLoading()) return;
        this.fetch();
    }

    /** Принудительная перезагрузка (после мутаций, retry) */
    refresh(): void {
        this.fetch();
    }

    // ─── ADMIN: секции ──────────────────────────────────

    createSection(dto: CreateSectionDto): Observable<SectionEntity> {
        return this.mutate(
            this.navigationApi.createSection(dto),
            this.translate('navAdmin.errors.createSection'),
        );
    }

    updateSection(id: string, dto: UpdateSectionDto): Observable<SectionEntity> {
        return this.mutate(
            this.navigationApi.updateSection(id, dto),
            this.translate('navAdmin.errors.updateSection'),
        );
    }

    deleteSection(id: string): Observable<void> {
        return this.mutate(
            this.navigationApi.deleteSection(id),
            this.translate('navAdmin.errors.deleteSection'),
        );
    }

    // ─── ADMIN: категории ───────────────────────────────

    createCategory(dto: CreateCategoryDto): Observable<CategoryEntity> {
        return this.mutate(
            this.navigationApi.createCategory(dto),
            this.translate('navAdmin.errors.createCategory'),
        );
    }

    updateCategory(id: string, dto: UpdateCategoryDto): Observable<CategoryEntity> {
        return this.mutate(
            this.navigationApi.updateCategory(id, dto),
            this.translate('navAdmin.errors.updateCategory'),
        );
    }

    deleteCategory(id: string): Observable<void> {
        return this.mutate(
            this.navigationApi.deleteCategory(id),
            this.translate('navAdmin.errors.deleteCategory'),
        );
    }

    /** DRY: 6 мутаций отличались только запросом и текстом ошибки */
    private mutate<T>(request$: Observable<T>, fallback: string): Observable<T> {
        return this.mutation.track(request$.pipe(tap(() => this.refresh())), fallback);
    }

    private fetch(): void {
        // БЫЛО: ошибка не сбрасывалась при retry — баннер висел поверх успешных данных
        this.treeErrorState.set(null);

        this.treeRequest.run(this.navigationApi.getTree(), {
            next: (tree) => {
                this.treeState.set(tree);
                this.loadedState.set(true);
            },
            error: (err: unknown) =>
                this.treeErrorState.set(
                    getErrorMessage(err, this.translate('navAdmin.errors.loadTree')),
                ),
        });
    }
}
