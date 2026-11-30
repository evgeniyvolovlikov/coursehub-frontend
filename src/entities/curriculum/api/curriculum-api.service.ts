import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    ArticleCurriculum,
    ArticleCurriculumSchema,
    CourseArticleCatalog,
    CourseArticleCatalogSchema,
    CourseArticleCoverage,
    CourseArticleCoverageSchema,
    LessonPanelArticles,
    LessonPanelArticlesSchema,
    SetArticleLessonsDto,
} from '@shared/api/contracts';

/** Эндпоинты связи «Статья → Урок → Модуль» (curriculum.controller.ts) */
@Injectable({ providedIn: 'root' })
export class CurriculumApiService extends BaseApiService {
    /**
     * GET /courses/:slug/lessons/:lessonId/articles — публично (OptionalJwt):
     * админ видит черновики, остальные — только опубликованные статьи
     */
    getLessonPanel(slug: string, lessonId: string): Observable<LessonPanelArticles> {
        return this.get(
            ApiPaths.COURSES.LESSON_ARTICLES(slug, lessonId),
            LessonPanelArticlesSchema,
        );
    }

    /**
     * GET /courses/:slug/articles — публично (OptionalJwt): все статьи курса с кодом.
     * Статей в курсе десятки, поэтому фильтр и поиск справочника работают на клиенте.
     */
    getCourseCatalog(slug: string): Observable<CourseArticleCatalog> {
        return this.get(ApiPaths.COURSES.ARTICLES(slug), CourseArticleCatalogSchema);
    }

    /** GET /courses/:slug/article-coverage — публично; считаются все запланированные статьи */
    getCourseCoverage(slug: string): Observable<CourseArticleCoverage> {
        return this.get(ApiPaths.COURSES.ARTICLE_COVERAGE(slug), CourseArticleCoverageSchema);
    }

    /**
     * PUT /articles/:id/lessons — ADMIN, полная замена. 400: уроки из разных курсов
     * или пустой список у статьи с кодом. Ответ — уроки и вычисленные модули статьи.
     */
    setArticleLessons(articleId: string, dto: SetArticleLessonsDto): Observable<ArticleCurriculum> {
        return this.put(ApiPaths.ARTICLES.LESSONS(articleId), dto, ArticleCurriculumSchema);
    }
}
