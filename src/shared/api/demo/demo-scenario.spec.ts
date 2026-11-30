import { afterEach, describe, expect, it } from 'vitest';

import { DEMO_SCENARIO_KEY, scenarioStorageKey } from '../../config/demo-scenario.config';
import { DEMO_PRIMARY_COURSE_ID } from '../../config/demo-template.config';
import { CourseArticleCoverageSchema } from '../contracts/curriculum.contract';
import { DEMO_COURSES_KEY, readDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { resetDemoStorage } from './demo-reset';
import { demoProfile } from './demo-session';

const admin = demoProfile('admin');
const path = '/courses/' + DEMO_PRIMARY_COURSE_ID;
const sampleKey = scenarioStorageKey(DEMO_COURSES_KEY, 'sample');

describe('demo scenarios', () => {
    afterEach(() => {
        localStorage.removeItem(DEMO_SCENARIO_KEY);
        localStorage.removeItem(DEMO_COURSES_KEY);
        localStorage.removeItem(sampleKey);
    });

    it('preserves lesson relationships and module coverage in the filled sample', () => {
        const template = readDemoCourses(null, 'template');
        const sample = readDemoCourses(null, 'sample');
        expect(sample.courses[0]?.title).toBe('Основы управления проектами');
        expect(sample.lessons.map((lesson) => lesson.id)).toEqual(
            template.lessons.map((lesson) => lesson.id),
        );
        expect(sample.articles.map((entry) => [entry.article.code, entry.lessonIds])).toEqual(
            template.articles.map((entry) => [entry.article.code, entry.lessonIds]),
        );
        expect(sample.sections).toHaveLength(template.sections.length);
        expect(sample.progress).toHaveLength(4);
        expect(sample.reviews).toHaveLength(1);
        expect(sample.lessons.every((lesson) => lesson.videoUrl === null)).toBe(true);

        const api = new DemoCourses(null, true, 'sample');
        const coverage = CourseArticleCoverageSchema.parse(
            api.handle('GET', '/courses/demo-project-management/article-coverage', null, admin)
                ?.body,
        );
        expect(coverage.modules.map((module) => module.articlesCount)).toEqual([2, 3]);
    });

    it('isolates saved data even when a different scenario is selected in another tab', () => {
        localStorage.setItem(DEMO_SCENARIO_KEY, 'template');
        const template = new DemoCourses(localStorage, true);
        expect(template.handle('PATCH', path, { title: 'Мой шаблон' }, admin)?.status).toBe(200);

        localStorage.setItem(DEMO_SCENARIO_KEY, 'sample');
        const sample = new DemoCourses(localStorage, true);
        expect(sample.handle('PATCH', path, { title: 'Мой пример' }, admin)?.status).toBe(200);
        expect(
            template.handle('PATCH', path, { title: 'Мой обновлённый шаблон' }, admin)?.status,
        ).toBe(200);
        expect(readDemoCourses(localStorage, 'template').courses[0]?.title).toBe(
            'Мой обновлённый шаблон',
        );
        expect(readDemoCourses(localStorage, 'sample').courses[0]?.title).toBe('Мой пример');

        resetDemoStorage(localStorage);
        expect(localStorage.getItem(sampleKey)).toBeNull();
        expect(localStorage.getItem(DEMO_COURSES_KEY)).toBeNull();
        expect(localStorage.getItem(DEMO_SCENARIO_KEY)).toBeNull();
        expect(readDemoCourses(localStorage).courses[0]?.title).toBe('Название вашего курса');
    });
});
