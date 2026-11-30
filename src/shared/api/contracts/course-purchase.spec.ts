import { describe, expect, it } from 'vitest';

import { CoursePriceSchema, CoursePurchaseSchema } from './course.contract';

describe('purchase contract', () => {
    it.each([-1, 0.5, 100000001, null, '100'])('rejects price %s', (price) => {
        expect(CoursePriceSchema.safeParse(price).success).toBe(false);
    });

    it('requires an access grant', () => {
        const courseId = '00000000-0000-4000-8000-000000000001';
        expect(CoursePurchaseSchema.safeParse({ courseId, hasAccess: true }).success).toBe(true);
        expect(CoursePurchaseSchema.safeParse({ courseId, hasAccess: false }).success).toBe(false);
    });
});
