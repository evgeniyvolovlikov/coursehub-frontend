import { describe, expect, it } from 'vitest';

import { CourseStatusSchema, canAuthorEdit, courseStatusOf } from './course.contract';

describe('course moderation', () => {
    it.each([
        ['DRAFT', true],
        ['REJECTED', true],
        ['PENDING_REVIEW', false],
        ['PUBLISHED', false],
    ] as const)('author editing for %s is %s', (status, allowed) => {
        expect(canAuthorEdit({ status, isPublished: status === 'PUBLISHED' })).toBe(allowed);
    });

    it('supports legacy responses without status', () => {
        expect(courseStatusOf({ isPublished: false })).toBe('DRAFT');
        expect(courseStatusOf({ isPublished: true })).toBe('PUBLISHED');
    });

    it('rejects unknown status values', () => {
        expect(CourseStatusSchema.safeParse('UNKNOWN').success).toBe(false);
    });
});
