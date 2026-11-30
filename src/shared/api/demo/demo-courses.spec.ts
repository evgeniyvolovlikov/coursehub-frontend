import { afterEach, describe, expect, it } from 'vitest';

import {
    CourseEntitySchema,
    CourseListSchema,
    CourseSkeletonSchema,
} from '../contracts/course.contract';
import { LessonDetailSchema } from '../contracts/lesson.contract';
import { DEMO_COURSES_KEY, seedDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { demoProfile } from './demo-session';

const author = demoProfile('author');
const student = demoProfile('student');
const admin = demoProfile('admin');
const seed = seedDemoCourses();
const published = seed.courses[0]!;
const draft = seed.courses.find((course) => course.status === 'DRAFT')!;
const paidLesson = seed.lessons.find(
    (lesson) => lesson.courseId === published.id && !lesson.isFree,
)!;

describe('demo course API', () => {
    afterEach(() => localStorage.removeItem(DEMO_COURSES_KEY));

    it('lists only published courses and hides foreign drafts', () => {
        const api = new DemoCourses(null);
        const catalog = CourseListSchema.parse(api.handle('GET', '/courses', null, null)?.body);
        expect(catalog.map((course) => course.id)).toEqual([published.id]);
        expect(catalog.every((course) => course.isPublished)).toBe(true);
        const path = `/courses/${draft.slug}`;
        expect(api.handle('GET', path, null, student)?.status).toBe(404);
        expect(api.handle('GET', path, null, author)?.status).toBe(200);
        expect(api.handle('GET', path, null, admin)?.status).toBe(200);
    });

    it('lists every course for demo admin without widening the owned or public API', () => {
        const api = new DemoCourses(null, true);
        const path = '/demo/courses';
        expect(api.handle('GET', path, null, null)?.status).toBe(401);
        expect(api.handle('GET', path, null, student)?.status).toBe(403);
        expect(api.handle('GET', path, null, author)?.status).toBe(403);
        const managed = (): ReturnType<typeof CourseListSchema.parse> =>
            CourseListSchema.parse(api.handle('GET', path, null, admin)?.body);
        expect(managed().map((course) => course.id)).toEqual(
            expect.arrayContaining([published.id, draft.id]),
        );
        expect(
            CourseListSchema.parse(api.handle('GET', '/courses/me/owned', null, admin)?.body),
        ).toEqual([]);

        expect(
            api.handle('PATCH', `/courses/${published.id}`, { isPublished: false }, admin)?.status,
        ).toBe(200);
        expect(managed().find((course) => course.id === published.id)?.status).toBe('DRAFT');
        expect(CourseListSchema.parse(api.handle('GET', '/courses', null, null)?.body)).toEqual([]);
        expect(api.handle('DELETE', `/courses/${draft.id}`, null, admin)?.status).toBe(204);
        expect(managed().map((course) => course.id)).toEqual([published.id]);
    });

    it('protects paid content and persists an idempotent purchase', () => {
        const api = new DemoCourses(localStorage);
        const path = `/courses/${published.slug}`;
        const lessonPath = `${path}/lessons/${paidLesson.id}`;
        const before = CourseSkeletonSchema.parse(api.handle('GET', path, null, student)?.body);
        expect(before.sections[0]?.lessons[1]?.block).toBeNull();
        expect(api.handle('GET', lessonPath, null, null)?.status).toBe(401);
        expect(api.handle('GET', lessonPath, null, student)?.status).toBe(403);
        const purchase = `/courses/${published.id}/demo-purchase`;
        expect(api.handle('POST', purchase, {}, author)?.status).toBe(403);
        expect(api.handle('POST', purchase, {}, student)?.status).toBe(200);
        expect(api.handle('POST', purchase, {}, student)?.status).toBe(200);

        const restored = new DemoCourses(localStorage);
        const library = restored.handle('GET', '/courses/me/library', null, student);
        expect(CourseListSchema.parse(library?.body).map((course) => course.id)).toEqual([
            published.id,
        ]);
        const detail = LessonDetailSchema.parse(
            restored.handle('GET', lessonPath, null, student)?.body,
        );
        expect(detail.block).not.toBeNull();
    });

    it('opens published lessons in preview without granting purchases or draft access', () => {
        const api = new DemoCourses(null, true);
        const path = `/courses/${published.slug}`;
        const skeleton = CourseSkeletonSchema.parse(api.handle('GET', path, null, null)?.body);
        expect(skeleton.sections[0]?.lessons[1]?.block).not.toBeNull();
        expect(skeleton.sections[0]?.lessons[1]?.isFree).toBe(false);
        const lessonPath = `${path}/lessons/${paidLesson.id}`;
        expect(api.handle('GET', lessonPath, null, null)?.status).toBe(200);
        expect(api.handle('GET', lessonPath, null, student)?.status).toBe(200);
        const progress = `/courses/lessons/${paidLesson.id}/progress`;
        expect(api.handle('POST', progress, {}, null)?.status).toBe(401);
        expect(api.handle('POST', progress, {}, student)?.status).toBe(200);
        expect(api.handle('GET', `/courses/${draft.slug}`, null, null)?.status).toBe(404);
        expect(api.handle('GET', `/courses/${draft.slug}`, null, student)?.status).toBe(404);
        expect(api.handle('PATCH', `/courses/${published.id}`, {}, student)?.status).toBe(404);
        expect(
            api.handle('POST', `/courses/${published.id}/demo-purchase`, {}, student)?.status,
        ).toBe(404);
        expect(
            CourseListSchema.parse(api.handle('GET', '/courses/me/library', null, student)?.body),
        ).toEqual([]);
    });

    it('enforces ownership and moderation transitions', () => {
        const api = new DemoCourses(null);
        const path = `/courses/${draft.id}`;
        const moderation = `${path}/moderation`;
        expect(api.handle('PATCH', path, { title: 'Foreign' }, student)?.status).toBe(404);
        expect(api.handle('POST', moderation, { action: 'APPROVE' }, admin)?.status).toBe(409);
        expect(api.handle('POST', moderation, { action: 'SUBMIT' }, author)?.status).toBe(200);
        expect(api.handle('PATCH', path, { title: 'Locked' }, author)?.status).toBe(403);
        expect(api.handle('POST', moderation, { action: 'APPROVE' }, author)?.status).toBe(403);
        expect(api.handle('GET', '/courses/moderation/pending', null, student)?.status).toBe(403);
        const queue = api.handle('GET', '/courses/moderation/pending', null, admin);
        expect(CourseListSchema.parse(queue?.body)).toHaveLength(1);
        const approved = api.handle('POST', moderation, { action: 'APPROVE' }, admin);
        expect(CourseEntitySchema.parse(approved?.body).status).toBe('PUBLISHED');
        expect(api.handle('GET', `/courses/${draft.slug}`, null, student)?.status).toBe(200);
    });

    it('creates a draft, validates price and refuses to submit an empty course', () => {
        const api = new DemoCourses(null);
        const dto = {
            slug: 'new-demo',
            title: 'New course',
            description: 'Example',
            priceMinor: 0,
        };
        const invalid = api.handle('POST', '/courses', { ...dto, priceMinor: -1 }, author);
        expect(invalid?.status).toBe(400);
        const created = api.handle('POST', '/courses', dto, author);
        expect(created?.status).toBe(201);
        const course = CourseEntitySchema.parse(created?.body);
        expect(course.status).toBe('DRAFT');
        expect(api.handle('POST', '/courses', dto, author)?.status).toBe(409);
        const moderation = `/courses/${course.id}/moderation`;
        expect(api.handle('POST', moderation, { action: 'SUBMIT' }, author)?.status).toBe(409);
    });
});
