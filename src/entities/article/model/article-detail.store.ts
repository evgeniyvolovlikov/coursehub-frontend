import { Injectable, computed, inject, signal } from '@angular/core';

import { getErrorMessage } from '@shared/api/api-error';
import { Article, ArticleCurriculum, ArticleDetail } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { ArticleApiService } from '../api/article-api.service';

/**
 * Деталь одной статьи. НЕ root: провайдится там, где статья показывается
 * (ArticleViewComponent, ManageArticleComponent).
 *
 * БЫЛО: currentArticle жил в root ArticleStore. Глоссарий (drawer) и редактор делили
 * один слот: открытие статьи в глоссарии на странице редактора перетирало форму
 * (effect patchForm), а ошибка загрузки в drawer всплывала тостом редактора.
 * СТАЛО: у каждого потребителя изолированное состояние, общий — только кэш списка.
 */
@Injectable()
export class ArticleDetailStore {
    private readonly translate = injectTranslate();
    private readonly articleApi = inject(ArticleApiService);

    private readonly articleState = signal<ArticleDetail | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly request = createLatestRequest();

    readonly article = this.articleState.asReadonly();
    readonly error = this.errorState.asReadonly();
    readonly isLoading = this.request.loading;
    readonly articleId = computed(() => this.articleState()?.id ?? null);

    load(id: string): void {
        this.errorState.set(null);
        this.articleState.set(null);

        this.request.run(this.articleApi.getArticleById(id), {
            next: (article) => this.articleState.set(article),
            error: (err: unknown) =>
                this.errorState.set(
                    getErrorMessage(err, this.translate('article.errors.notFound')),
                ),
        });
    }

    /**
     * После успешного сохранения в редакторе — без повторного GET. Ответ POST/PATCH
     * не несёт уроков статьи: прежние сохраняются, пока их не заменит setCurriculum.
     */
    set(article: Article): void {
        this.articleState.update((current) => ({
            ...article,
            lessons: current?.id === article.id ? current.lessons : [],
            modules: current?.id === article.id ? current.modules : [],
        }));
    }

    /** После PUT /articles/:id/lessons: уроки и модули статьи из ответа сервера */
    setCurriculum(articleId: string, curriculum: ArticleCurriculum): void {
        this.articleState.update((current) =>
            current?.id === articleId ? { ...current, ...curriculum } : current,
        );
    }

    clear(): void {
        this.request.cancel();
        this.articleState.set(null);
        this.errorState.set(null);
    }
}
