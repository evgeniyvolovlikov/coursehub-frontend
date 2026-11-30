import { describe, expect, it } from 'vitest';

import {
    CourseReviewSummarySchema,
    MyReviewStateSchema,
    ReviewPageSchema,
    ReviewSchema,
} from '../contracts/review.contract';
import { seedDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { demoProfile } from './demo-session';

const student = demoProfile('student');
const admin = demoProfile('admin');
const seed = seedDemoCourses();
const course = seed.courses[0]!;
const path = `/courses/${course.slug}/reviews`;
const mine = `${path}/me`;
const summary = `${path}/summary`;

describe('demo reviews', () => {
    it('requires progress and publishes only after admin approval', () => {
        const api = new DemoCourses(null);
        const dto = { rating: 5, body: 'Useful course' };
        expect(api.handle('PUT', mine, dto, null)?.status).toBe(401);
        expect(api.handle('PUT', mine, dto, student)?.status).toBe(403);
        expect(api.handle('PUT', mine, dto, admin)?.status).toBe(403);
        api.handle('POST', `/courses/${course.id}/demo-purchase`, {}, student);
        for (const lesson of seed.lessons.filter((entry) => entry.courseId === course.id)) {
            api.handle('POST', `/courses/lessons/${lesson.id}/progress`, {}, student);
        }
        const result = api.handle('PUT', mine, dto, student);
        const review = MyReviewStateSchema.parse(result?.body).review!;
        expect(review.status).toBe('PENDING');
        const guestList = api.handle('GET', path, null, null);
        expect(ReviewPageSchema.parse(guestList?.body).items).toEqual([]);
        const adminList = api.handle('GET', path, null, admin);
        expect(ReviewPageSchema.parse(adminList?.body).items).toHaveLength(1);
        const restore = `/reviews/${review.id}/restore`;
        expect(api.handle('POST', restore, {}, student)?.status).toBe(403);
        const approved = api.handle('POST', restore, {}, admin);
        expect(ReviewSchema.parse(approved?.body).status).toBe('PUBLISHED');
        const stats = api.handle('GET', summary, null, null);
        expect(CourseReviewSummarySchema.parse(stats?.body)).toMatchObject({
            count: 1,
            average: 5,
        });
        const edited = api.handle('PUT', mine, { rating: 4, body: '' }, student);
        expect(MyReviewStateSchema.parse(edited?.body).review?.status).toBe('PENDING');
        const removed = api.handle('DELETE', mine, null, student);
        expect(MyReviewStateSchema.parse(removed?.body).review).toBeNull();
    });
});
