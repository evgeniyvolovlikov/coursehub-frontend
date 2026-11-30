import { afterEach, describe, expect, it } from 'vitest';

import { CourseProgressStatsSchema, CourseSkeletonSchema } from '../contracts/course.contract';
import { EngagementSummarySchema, MyLikesSchema } from '../contracts/engagement.contract';
import { CourseResumeSchema, LessonPositionSchema } from '../contracts/playback.contract';
import { DEMO_COURSES_KEY, seedDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { demoProfile } from './demo-session';

const student = demoProfile('student');
const author = demoProfile('author');
const admin = demoProfile('admin');
const seed = seedDemoCourses();
const course = seed.courses[0]!;
const free = seed.lessons.find((lesson) => lesson.courseId === course.id && lesson.isFree)!;
const paid = seed.lessons.find((lesson) => lesson.courseId === course.id && !lesson.isFree)!;
const path = `/courses/${course.slug}`;
const progress = `${path}/progress`;
const resume = `${path}/resume`;
const freePath = `/courses/lessons/${free.id}`;
const paidPath = `/courses/lessons/${paid.id}`;

describe('demo learning', () => {
    afterEach(() => localStorage.removeItem(DEMO_COURSES_KEY));

    it('persists progress per account and requires purchase for paid lessons', () => {
        const api = new DemoCourses(localStorage);
        expect(api.handle('POST', `${paidPath}/progress`, {}, student)?.status).toBe(403);
        expect(api.handle('POST', `${freePath}/progress`, {}, null)?.status).toBe(401);
        expect(api.handle('POST', `${freePath}/progress`, {}, student)?.body).toEqual({
            completed: true,
        });

        const restored = new DemoCourses(localStorage);
        const stats = restored.handle('GET', progress, null, student);
        expect(CourseProgressStatsSchema.parse(stats?.body).percentage).toBe(25);
        const other = restored.handle('GET', progress, null, author);
        expect(CourseProgressStatsSchema.parse(other?.body).completedLessons).toBe(0);
        const skeleton = restored.handle('GET', path, null, student);
        const lessons = CourseSkeletonSchema.parse(skeleton?.body).sections[0]?.lessons;
        expect(lessons?.[0]?.isCompleted).toBe(true);
        expect(lessons?.[1]?.isCompleted).toBe(false);
        const next = restored.handle('GET', resume, null, student);
        expect(CourseResumeSchema.parse(next?.body)).toMatchObject({
            state: 'NEXT_LESSON',
            lesson: { id: paid.id },
        });
        restored.handle('POST', `/courses/${course.id}/demo-purchase`, {}, student);
        expect(restored.handle('POST', `${paidPath}/progress`, {}, student)?.status).toBe(200);
        for (const lesson of seed.lessons.filter(
            (entry) => entry.courseId === course.id && entry.id !== free.id && entry.id !== paid.id,
        )) {
            const result = restored.handle(
                'POST',
                `/courses/lessons/${lesson.id}/progress`,
                {},
                student,
            );
            expect(result?.status).toBe(200);
        }
        const completed = restored.handle('GET', resume, null, student);
        expect(CourseResumeSchema.parse(completed?.body).state).toBe('COMPLETED_LAST');
    });

    it('saves positions with bounds and restores the current lesson', () => {
        const api = new DemoCourses(null);
        const position = `${freePath}/position`;
        const dto = { positionSeconds: 42, durationSeconds: 300 };
        expect(api.handle('PUT', position, dto, student)?.status).toBe(204);
        const result = api.handle('GET', position, null, student);
        expect(LessonPositionSchema.parse(result?.body).resumeSeconds).toBe(42);
        const current = api.handle('GET', resume, null, student);
        expect(CourseResumeSchema.parse(current?.body)).toMatchObject({
            state: 'IN_PROGRESS',
            lesson: { id: free.id },
            resumeSeconds: 42,
        });
        const invalid = { ...dto, positionSeconds: -1 };
        expect(api.handle('PUT', position, invalid, student)?.status).toBe(400);
        expect(api.handle('PUT', `${paidPath}/position`, dto, student)?.status).toBe(403);
    });

    it('keeps likes idempotent and does not record views', () => {
        const api = new DemoCourses(null);
        const like = `${freePath}/like`;
        expect(api.handle('PUT', like, {}, null)?.status).toBe(401);
        api.handle('PUT', like, {}, student);
        api.handle('PUT', like, {}, student);
        api.handle('PUT', like, {}, admin);
        const result = api.handle('GET', `${freePath}/engagement`, null, student);
        expect(EngagementSummarySchema.parse(result?.body)).toMatchObject({
            likesCount: 1,
            likedByMe: true,
        });
        const mine = api.handle('GET', '/likes/me', null, student);
        expect(MyLikesSchema.parse(mine?.body).lessons.total).toBe(1);
        const other = api.handle('GET', '/likes/me', null, author);
        expect(MyLikesSchema.parse(other?.body).lessons.total).toBe(0);
        const view = api.handle('PUT', `${freePath}/view`, {}, student);
        expect(EngagementSummarySchema.parse(view?.body).viewsCount).toBe(0);
        api.handle('DELETE', like, null, student);
        const empty = api.handle('GET', '/likes/me', null, student);
        expect(MyLikesSchema.parse(empty?.body).lessons.total).toBe(0);
    });
});
