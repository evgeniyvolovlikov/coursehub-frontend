import { describe, expect, it } from 'vitest';

import {
    CourseEntitySchema,
    CourseSectionEntitySchema,
    CourseSkeletonSchema,
} from '../contracts/course.contract';
import { ReplaceModuleRangesResultSchema } from '../contracts/curriculum.contract';
import { LessonEntitySchema } from '../contracts/lesson.contract';
import { seedDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { demoProfile } from './demo-session';

const author = demoProfile('author');
const student = demoProfile('student');
const admin = demoProfile('admin');
const seed = seedDemoCourses();
const draft = seed.courses.find((course) => course.status === 'DRAFT')!;
const first = seed.sections.find((section) => section.courseId === draft.id)!;
const base = `/courses/${draft.id}`;
const lessonPath = `${base}/lessons`;
const rangesPath = `${base}/module-ranges`;
const lessonDto = { title: 'Practice', sequenceOrder: 3, isFree: true };

describe('demo course editor', () => {
    it('enforces ownership, validates lesson numbers and locks pending courses', () => {
        const api = new DemoCourses(null);
        expect(api.handle('POST', lessonPath, lessonDto, student)?.status).toBe(404);
        expect(api.handle('POST', lessonPath, lessonDto, null)?.status).toBe(401);
        expect(api.handle('POST', lessonPath, lessonDto, author)?.status).toBe(400);
        const duplicate = { ...lessonDto, sequenceOrder: 1 };
        expect(api.handle('POST', lessonPath, duplicate, author)?.status).toBe(409);
        const moderation = `${base}/moderation`;
        expect(api.handle('POST', moderation, { action: 'SUBMIT' }, author)?.status).toBe(200);
        expect(api.handle('POST', lessonPath, lessonDto, author)?.status).toBe(403);
        expect(api.handle('POST', lessonPath, lessonDto, admin)?.status).toBe(400);
    });

    it('reassigns lessons by number and rejects gaps and manual assignments', () => {
        const api = new DemoCourses(null);
        const dto = { title: 'Practice', slug: 'practice', orderIndex: 1 };
        const response = api.handle('POST', `${base}/sections`, dto, author);
        expect(response?.status).toBe(201);
        const second = CourseSectionEntitySchema.parse(response?.body);
        const modules = [
            { sectionId: first.id, lessonFrom: 1, lessonTo: 1 },
            { sectionId: second.id, lessonFrom: 2, lessonTo: 4 },
        ];
        const gap = { modules: [modules[0], { ...modules[1], lessonFrom: 3 }] };
        expect(api.handle('PUT', rangesPath, gap, author)?.status).toBe(400);
        const result = api.handle('PUT', rangesPath, { modules }, author);
        expect(ReplaceModuleRangesResultSchema.parse(result?.body).lessonsReassigned).toBe(1);

        const manual = { ...lessonDto, sectionId: first.id };
        expect(api.handle('POST', lessonPath, manual, author)?.status).toBe(400);
        const created = api.handle('POST', lessonPath, lessonDto, author);
        expect(created?.status).toBe(201);
        const lesson = LessonEntitySchema.parse(created?.body);
        expect(lesson.sectionId).toBe(second.id);
        const item = `/courses/lessons/${lesson.id}`;
        expect(api.handle('PATCH', item, { sequenceOrder: 4 }, author)?.status).toBe(200);
        const sectionPath = `/courses/sections/${second.id}`;
        expect(api.handle('DELETE', sectionPath, null, author)?.status).toBe(409);
        const skeleton = api.handle('GET', `/courses/${draft.slug}`, null, author);
        const course = CourseSkeletonSchema.parse(skeleton?.body);
        expect(course.sections[1]?.moduleNumber).toBe('01');
        expect(course.sections[1]?.lessons.map((entry) => entry.sequenceOrder)).toEqual([2, 4]);
        expect(api.handle('DELETE', item, null, author)?.status).toBe(204);
    });

    it('keeps new lessons unassigned until ranges exist and supports text updates', () => {
        const api = new DemoCourses(null);
        const dto = { title: 'New', slug: 'new-editor-course', description: 'Example' };
        const created = api.handle('POST', '/courses', dto, author);
        const course = CourseEntitySchema.parse(created?.body);
        const path = `/courses/${course.id}/lessons`;
        const response = api.handle('POST', path, lessonDto, author);
        const lesson = LessonEntitySchema.parse(response?.body);
        expect(lesson.sectionId).toBeNull();
        const item = `/courses/lessons/${lesson.id}`;
        const block = { type: 'TEXT', data: { format: 'MARKDOWN', content: '# Practice' } };
        const updated = api.handle('PATCH', item, { block }, author);
        expect(LessonEntitySchema.parse(updated?.body).block).toEqual(block);
        const external = { videoUrl: 'https://example.com/video.mp4' };
        expect(api.handle('PATCH', item, external, author)?.status).toBe(400);
    });
});
