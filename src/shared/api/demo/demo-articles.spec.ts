import { describe, expect, it } from 'vitest';

import { ArticleDetailSchema, ArticleListResponseSchema } from '../contracts/article.contract';
import { CourseSkeletonSchema } from '../contracts/course.contract';
import {
    CourseArticleCatalogSchema,
    CourseArticleCoverageSchema,
    LessonPanelArticlesSchema,
} from '../contracts/curriculum.contract';
import { seedDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { demoProfile } from './demo-session';

const seed = seedDemoCourses();
const course = seed.courses[0]!;
const path = `/courses/${course.slug}`;

describe('demo articles', () => {
    it('keeps article codes, lesson relations and module totals consistent', () => {
        const api = new DemoCourses(null);
        const response = api.handle('GET', path, null, null);
        const skeleton = CourseSkeletonSchema.parse(response?.body);
        const lesson = skeleton.sections[0]!.lessons[0]!;
        const article = lesson.articles[0]!;
        expect(article.code).toBe('Гл-01');
        const panel = api.handle('GET', `${path}/lessons/${lesson.id}/articles`, null, null);
        expect(LessonPanelArticlesSchema.parse(panel?.body).items[0]?.code).toBe(article.code);
        const detail = api.handle('GET', `/articles/${article.id}`, null, null);
        expect(ArticleDetailSchema.parse(detail?.body).lessons[0]?.number).toBe(1);
        const catalog = api.handle('GET', `${path}/articles`, null, null);
        expect(CourseArticleCatalogSchema.parse(catalog?.body).items[0]?.moduleIds).toEqual([
            skeleton.sections[0]!.id,
        ]);
        const coverage = api.handle('GET', `${path}/article-coverage`, null, null);
        const stats = CourseArticleCoverageSchema.parse(coverage?.body);
        expect(stats.totals).toMatchObject({
            articles: 5,
            articlesAcrossModules: 5,
            lessonsWithArticles: 4,
        });
        expect(stats.modules.map((module) => module.articlesCount)).toEqual([2, 3]);
        const codesByLesson = skeleton.sections
            .flatMap((section) => section.lessons)
            .map((entry) => entry.articles.map((item) => item.code));
        expect(codesByLesson).toEqual([['Гл-01'], ['Шп-01'], ['Гл-02', 'Ал-01'], ['Зд-01']]);
        expect(stats.lessonsOutsideModules).toEqual([]);
        expect(stats.articlesWithoutLessons).toEqual([]);
        api.handle('DELETE', `/courses/lessons/${lesson.id}`, null, demoProfile('admin'));
        const updated = api.handle('GET', `${path}/article-coverage`, null, null);
        expect(CourseArticleCoverageSchema.parse(updated?.body).totals.articles).toBe(4);
        expect(api.handle('GET', `/articles/${article.id}`, null, null)?.status).toBe(404);
    });

    it('supports paginated lists of synthetic articles', () => {
        const api = new DemoCourses(null);
        const query = new URLSearchParams({ limit: '1', offset: '0' });
        const response = api.handle('GET', '/articles', null, null, query);
        expect(ArticleListResponseSchema.parse(response?.body)).toMatchObject({ total: 5 });
        expect(ArticleListResponseSchema.parse(response?.body).items).toHaveLength(1);
    });
});
