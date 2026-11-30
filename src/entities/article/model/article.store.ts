import { Injectable, computed, inject, signal } from '@angular/core';

import { Observable, tap } from 'rxjs';

import { getErrorMessage } from '@shared/api/api-error';
import {
    ARTICLES_PAGE_LIMIT,
    Article,
    ArticleListItem,
    CreateArticleDto,
    GetArticlesQueryDto,
    UpdateArticleDto,
} from '@shared/api/contracts';
import { createLatestRequest, createMutationState } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { ArticleApiService } from '../api/article-api.service';

/**
 * Root-стор: список статей (пагинация) + ADMIN-мутации.
 * Элементы списка — ArticleListItem (бекенд не отдаёт blocks/description в списке).
 * Деталь статьи вынесена в ArticleDetailStore (component-scoped) — см. его комментарий.
 */
@Injectable({ providedIn: 'root' })
export class ArticleStore {
    private readonly translate = injectTranslate();
    private readonly articleApi = inject(ArticleApiService);

    private readonly itemsState = signal<ArticleListItem[]>([]);
    private readonly totalState = signal(0);
    private readonly queryState = signal<GetArticlesQueryDto>({
        limit: ARTICLES_PAGE_LIMIT.DEFAULT,
    });
    private readonly listErrorState = signal<string | null>(null);

    private readonly listRequest = createLatestRequest();
    private readonly mutation = createMutationState();

    readonly articles = this.itemsState.asReadonly();
    readonly total = this.totalState.asReadonly();
    readonly query = this.queryState.asReadonly();
    readonly isListLoading = this.listRequest.loading;
    readonly listError = this.listErrorState.asReadonly();
    readonly isMutating = this.mutation.pending;
    readonly mutationError = this.mutation.error;

    readonly hasMore = computed(() => this.totalState() > this.itemsState().length);

    /** reset=true — новый набор фильтров; reset=false — append следующей страницы */
    loadList(query?: GetArticlesQueryDto, options: { reset?: boolean } = {}): void {
        const isReset = options.reset ?? true;

        if (query) {
            this.queryState.set(query);
        } else if (!isReset) {
            this.queryState.update((q) => ({ ...q, offset: this.itemsState().length }));
        }

        this.listErrorState.set(null);

        this.listRequest.run(this.articleApi.getArticles(this.queryState()), {
            next: ({ items, total }) => {
                this.itemsState.update((current) => (isReset ? items : [...current, ...items]));
                this.totalState.set(total);
            },
            error: (err: unknown) =>
                this.listErrorState.set(
                    getErrorMessage(err, this.translate('article.errors.loadList')),
                ),
        });
    }

    setQuery(partial: Partial<GetArticlesQueryDto>): void {
        this.loadList({ ...this.queryState(), ...partial, offset: 0 });
    }

    loadMore(): void {
        if (this.isListLoading() || !this.hasMore()) return;
        this.loadList(undefined, { reset: false });
    }

    // ─── ADMIN ──────────────────────────────────────────

    createArticle(dto: CreateArticleDto): Observable<Article> {
        return this.mutation.track(
            this.articleApi.createArticle(dto).pipe(
                tap((created) => {
                    this.itemsState.update((items) => [created, ...items]);
                    this.totalState.update((total) => total + 1);
                }),
            ),
            this.translate('article.errors.create'),
        );
    }

    updateArticle(id: string, dto: UpdateArticleDto): Observable<Article> {
        return this.mutation.track(
            this.articleApi
                .updateArticle(id, dto)
                .pipe(
                    tap((updated) =>
                        this.itemsState.update((items) =>
                            items.map((item) => (item.id === id ? updated : item)),
                        ),
                    ),
                ),
            this.translate('article.errors.update'),
        );
    }

    deleteArticle(id: string): Observable<void> {
        return this.mutation.track(
            this.articleApi.deleteArticle(id).pipe(
                tap(() => {
                    this.itemsState.update((items) => items.filter((item) => item.id !== id));
                    this.totalState.update((total) => Math.max(0, total - 1));
                }),
            ),
            this.translate('article.errors.delete'),
        );
    }
}
