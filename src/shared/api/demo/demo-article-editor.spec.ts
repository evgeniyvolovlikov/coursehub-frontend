import { afterEach, describe, expect, it } from 'vitest';

import { ArticleDetailSchema, ArticleSchema } from '../contracts/article.contract';
import { CourseArticleCoverageSchema } from '../contracts/curriculum.contract';
import { NavCategoryEntitySchema, NavSectionEntitySchema } from '../contracts/navigation.contract';
import { DEMO_COURSES_KEY, seedDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { demoProfile } from './demo-session';

const admin = demoProfile('admin');
const student = demoProfile('student');
const seed = seedDemoCourses();
const course = seed.courses[0]!;
const source = seed.articles[0]!.article;
const lessons = seed.lessons.filter((lesson) => lesson.courseId === course.id);
const path = `/articles/${source.id}`;
const coverage = `/courses/${course.slug}/article-coverage`;

describe('demo article editor', () => {
    afterEach(() => localStorage.removeItem(DEMO_COURSES_KEY));

    it('validates permissions, unique codes and lesson relations', () => {
        const api = new DemoCourses(localStorage);
        expect(api.handle('PATCH', path, { title: 'New' }, student)?.status).toBe(403);
        expect(api.handle('PATCH', path, { kindNumber: 2 }, admin)?.status).toBe(409);
        const links = `${path}/lessons`;
        expect(api.handle('PUT', links, { lessonIds: [] }, admin)?.status).toBe(400);
        const foreign = seed.lessons.find((lesson) => lesson.courseId !== course.id)!;
        const mixed = { lessonIds: [lessons[0]!.id, foreign.id] };
        expect(api.handle('PUT', links, mixed, admin)?.status).toBe(400);
        const dto = { lessonIds: lessons.map((lesson) => lesson.id) };
        expect(api.handle('PUT', links, dto, admin)?.status).toBe(200);

        const restored = new DemoCourses(localStorage);
        const result = restored.handle('GET', path, null, admin);
        expect(ArticleDetailSchema.parse(result?.body).lessons).toHaveLength(4);
        const stats = restored.handle('GET', coverage, null, admin);
        expect(CourseArticleCoverageSchema.parse(stats?.body).totals).toMatchObject({
            articles: 5,
            articlesAcrossModules: 6,
            lessonsWithArticles: 4,
        });
    });

    it('creates, edits and deletes articles and navigation entities', () => {
        const api = new DemoCourses(null);
        const section = api.handle('POST', '/navigation/sections', { title: 'New' }, admin);
        const sectionId = NavSectionEntitySchema.parse(section?.body).id;
        const categoryDto = { title: 'New category', sectionId };
        const category = api.handle('POST', '/navigation/categories', categoryDto, admin);
        const categoryId = NavCategoryEntitySchema.parse(category?.body).id;
        const dto = {
            title: 'New article',
            slug: 'new-article',
            leadText: 'Example',
            description: 'Example',
            categoryId,
            tags: ['THEORY'],
            status: 'DRAFT',
            level: 'BEGINNER',
            readingTimeMinutes: 1,
            blocks: [],
            kind: 'GLOSSARY',
            kindNumber: 3,
        };
        const response = api.handle('POST', '/articles', dto, admin);
        expect(response?.status).toBe(201);
        const created = ArticleSchema.parse(response?.body);
        expect(created.code).toBe('Гл-03');
        const detail = `/articles/${created.id}`;
        expect(api.handle('GET', detail, null, null)?.status).toBe(404);
        const sectionPath = `/navigation/sections/${sectionId}`;
        expect(api.handle('DELETE', sectionPath, null, admin)?.status).toBe(409);
        expect(api.handle('DELETE', detail, null, admin)?.status).toBe(204);
        expect(api.handle('DELETE', sectionPath, null, admin)?.status).toBe(204);
    });
});
