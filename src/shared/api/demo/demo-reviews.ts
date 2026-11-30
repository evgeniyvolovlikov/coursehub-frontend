import * as z from 'zod';

import { UserProfile } from '../contracts/profile.contract';
import {
    CourseReview,
    CourseReviewSummary,
    MyReviewState,
    REVIEW_BODY_MAX_LENGTH,
    ReviewRatingSchema,
} from '../contracts/review.contract';
import { DemoCourseData, StoredCourse } from './demo-course-data';
import { DemoResult, denied, invalid, missing, ok, unauthorized } from './demo-result';

type StoredReview = DemoCourseData['reviews'][number];

const SaveSchema = z.strictObject({
    rating: ReviewRatingSchema,
    body: z.string().max(REVIEW_BODY_MAX_LENGTH),
});

export class DemoReviews {
    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
    ) {}

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
        query: URLSearchParams,
    ): DemoResult | null {
        const moderation = /^\/reviews\/([^/]+)\/(hide|restore)$/.exec(path);
        if (method === 'POST' && moderation?.[1]) {
            if (!user) return unauthorized();
            if (user.role !== 'ADMIN') return denied();
            const review = this.data.reviews.find((entry) => entry.id === moderation[1]);
            if (!review) return missing();
            const status = moderation[2] === 'hide' ? 'HIDDEN' : 'PUBLISHED';
            if (review.status === status) return denied();
            review.status = status;
            this.save();
            return ok(this.view(review, user));
        }
        const match = /^\/courses\/([^/]+)\/reviews(?:\/(summary|me))?$/.exec(path);
        if (!match?.[1]) return null;
        const course = this.data.courses.find((entry) => entry.slug === match[1]);
        if (!course || (!course.isPublished && user?.role !== 'ADMIN')) return missing();
        const action = match[2];
        if (method === 'GET' && action === 'summary') {
            return ok(this.summary(course, user));
        }
        if (method === 'GET' && !action) {
            const rating = query.get('rating');
            const cursor = query.get('cursor');
            const items = this.data.reviews
                .filter(
                    (review) =>
                        review.courseId === course.id &&
                        (review.status === 'PUBLISHED' || user?.role === 'ADMIN') &&
                        (!rating || String(review.rating) === rating),
                )
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
            const start = cursor ? items.findIndex((entry) => entry.id === cursor) + 1 : 0;
            const page = items.slice(start, start + 20);
            return ok({
                items: page.map((review) => this.view(review, user)),
                nextCursor: start + 20 < items.length ? (page.at(-1)?.id ?? null) : null,
            });
        }
        if (action !== 'me') return null;
        if (!user) return unauthorized();
        if (method === 'PUT') {
            const parsed = SaveSchema.safeParse(body);
            if (!parsed.success) return invalid();
            if (!this.mine(course, user).canReview) return denied();
            const existing = this.data.reviews.find(
                (entry) => entry.courseId === course.id && entry.userId === user.userId,
            );
            const date = new Date().toISOString();
            const text = parsed.data.body.trim();
            if (existing) {
                existing.rating = parsed.data.rating;
                existing.body = text;
                existing.status = 'PENDING';
                existing.editedAt = date;
            } else {
                this.data.reviews.push({
                    id: crypto.randomUUID(),
                    courseId: course.id,
                    userId: user.userId,
                    rating: parsed.data.rating,
                    body: text,
                    status: 'PENDING',
                    createdAt: date,
                    editedAt: null,
                });
            }
            this.save();
            return ok(this.mine(course, user));
        }
        if (method === 'DELETE') {
            this.data.reviews = this.data.reviews.filter(
                (entry) => entry.courseId !== course.id || entry.userId !== user.userId,
            );
            this.save();
            return ok(this.mine(course, user));
        }
        return null;
    }

    private view(review: StoredReview, user: UserProfile | null): CourseReview {
        return {
            id: review.id,
            rating: review.rating,
            body: review.body || null,
            status: review.status,
            author: {
                id: review.userId,
                username: review.userId.endsWith('001') ? 'demo_student' : 'demo_author',
                avatarUrl: null,
            },
            editedAt: review.editedAt,
            createdAt: review.createdAt,
            permissions: {
                canEdit: review.userId === user?.userId,
                canHide: user?.role === 'ADMIN' && review.status !== 'HIDDEN',
                canRestore: user?.role === 'ADMIN' && review.status !== 'PUBLISHED',
            },
        };
    }

    private mine(course: StoredCourse, user: UserProfile): MyReviewState {
        const lessons = this.data.lessons.filter((lesson) => lesson.courseId === course.id);
        const completedLessons = lessons.filter((lesson) =>
            this.data.progress.some(
                (entry) => entry.userId === user.userId && entry.lessonId === lesson.id,
            ),
        ).length;
        const requiredLessons = Math.max(1, Math.min(10, lessons.length));
        const reason =
            user.role === 'ADMIN'
                ? 'ADMIN'
                : completedLessons < requiredLessons
                  ? 'NOT_ENOUGH_PROGRESS'
                  : null;
        const review = this.data.reviews.find(
            (entry) => entry.courseId === course.id && entry.userId === user.userId,
        );
        return {
            canReview: reason === null,
            reason,
            completedLessons,
            requiredLessons,
            review: review ? this.view(review, user) : null,
        };
    }

    private summary(course: StoredCourse, user: UserProfile | null): CourseReviewSummary {
        const published = this.data.reviews.filter(
            (review) => review.courseId === course.id && review.status === 'PUBLISHED',
        );
        const distribution = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
        for (const review of published) distribution[review.rating]++;
        const sum = published.reduce((total, review) => total + review.rating, 0);
        return {
            courseId: course.id,
            count: published.length,
            average: published.length ? Math.round((sum / published.length) * 10) / 10 : null,
            distribution,
            me: user ? this.mine(course, user) : null,
        };
    }
}
