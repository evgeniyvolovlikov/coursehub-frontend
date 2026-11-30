import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    ARTICLES_PAGE_LIMIT,
    Article,
    ArticleDetail,
    ArticleDetailSchema,
    ArticleListResponse,
    ArticleListResponseSchema,
    ArticleSchema,
    CreateArticleDto,
    GetArticlesQueryDto,
    UpdateArticleDto,
} from '@shared/api/contracts';

const clamp = (value: number | undefined, min: number, max: number): number | undefined =>
    value === undefined ? undefined : Math.min(max, Math.max(min, value));

@Injectable({ providedIn: 'root' })
export class ArticleApiService extends BaseApiService {
    /**
     * GET /api/articles — публично; limit вне 1–100 и offset > 10 000 бекенд отклонит 400.
     * Фильтр status учитывается только для ADMIN (get-articles-query.dto.ts).
     * Ответ — проекция без blocks/description (ArticleListItem).
     */
    getArticles(query: GetArticlesQueryDto = {}): Observable<ArticleListResponse> {
        const { status, categoryId, limit, offset } = query;
        return this.get(ApiPaths.ARTICLES.ROOT, ArticleListResponseSchema, {
            status,
            categoryId,
            limit: clamp(limit, ARTICLES_PAGE_LIMIT.MIN, ARTICLES_PAGE_LIMIT.MAX),
            offset: clamp(offset, 0, ARTICLES_PAGE_LIMIT.MAX_OFFSET),
        });
    }

    /**
     * GET /api/articles/:id — только UUID (ParseUUIDPipe). Черновики — автор/ADMIN.
     * Вместе со статьёй приходят её уроки и вычисленные сервером модули.
     */
    getArticleById(id: string): Observable<ArticleDetail> {
        return this.get(ApiPaths.ARTICLES.BY_ID(id), ArticleDetailSchema);
    }

    createArticle(dto: CreateArticleDto): Observable<Article> {
        return this.post(ApiPaths.ARTICLES.ROOT, dto, ArticleSchema);
    }

    updateArticle(id: string, dto: UpdateArticleDto): Observable<Article> {
        return this.patch(ApiPaths.ARTICLES.BY_ID(id), dto, ArticleSchema);
    }

    /** 204 No Content */
    deleteArticle(id: string): Observable<void> {
        return this.delete(ApiPaths.ARTICLES.BY_ID(id));
    }
}
