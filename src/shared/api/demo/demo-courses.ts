import * as z from 'zod';

import { readDemoScenario } from '../../config/demo-scenario.config';
import { ApiPaths } from '../api.paths';
import { SLUG_PATTERN } from '../contracts/common.contract';
import {
    COURSE_DESCRIPTION_MAX_LENGTH,
    CourseListItemSchema,
    CoursePriceSchema,
    CourseSkeletonLesson,
    CourseSkeletonSchema,
    CourseStatus,
    canAuthorEdit,
    courseStatusOf,
} from '../contracts/course.contract';
import { formatModuleNumber } from '../contracts/curriculum.contract';
import { LessonDetailSchema, LessonEntity } from '../contracts/lesson.contract';
import { UserProfile } from '../contracts/profile.contract';
import { demoAnalytics } from './demo-analytics';
import { DemoArticles } from './demo-articles';
import { DemoCertificates } from './demo-certificates';
import { DemoComments } from './demo-comments';
import { DemoCourseData, StoredCourse, readDemoCourses, saveDemoCourses } from './demo-course-data';
import { DemoCourseEditor } from './demo-course-editor';
import { DemoLearning } from './demo-learning';
import { DemoNewsletter } from './demo-newsletter';
import { DemoResult, conflict, denied, invalid, missing, ok, unauthorized } from './demo-result';
import { DemoReviews } from './demo-reviews';
import { DemoSupport } from './demo-support';

const CreateSchema = z.strictObject({
    slug: z.string().max(255).regex(SLUG_PATTERN),
    title: z.string().min(1).max(255),
    description: z.string().min(1).max(COURSE_DESCRIPTION_MAX_LENGTH),
    priceMinor: CoursePriceSchema.optional(),
    isPublished: z.boolean().optional(),
});
const UpdateSchema = CreateSchema.partial();
const ActionSchema = z.strictObject({
    action: z.enum(['SUBMIT', 'WITHDRAW', 'APPROVE', 'REJECT']),
});

export class DemoCourses {
    private readonly data: DemoCourseData;
    private readonly editor: DemoCourseEditor;
    private readonly learning: DemoLearning;
    private readonly reviews: DemoReviews;
    private readonly articles: DemoArticles;
    private readonly comments: DemoComments;
    private readonly certificates: DemoCertificates;
    private readonly support: DemoSupport;
    private readonly newsletter: DemoNewsletter;

    constructor(
        private readonly storage: Storage | null,
        private readonly openPreview = false,
        private readonly scenario = readDemoScenario(storage),
    ) {
        this.data = readDemoCourses(storage, this.scenario);
        this.editor = new DemoCourseEditor(this.data, () => this.save());
        this.learning = new DemoLearning(this.data, () => this.save(), openPreview);
        this.reviews = new DemoReviews(this.data, () => this.save());
        this.articles = new DemoArticles(this.data, () => this.save());
        this.comments = new DemoComments(this.data, () => this.save(), openPreview);
        this.certificates = new DemoCertificates(this.data, () => this.save());
        this.support = new DemoSupport(this.data, () => this.save());
        this.newsletter = new DemoNewsletter(this.data, () => this.save());
    }

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
        query = new URLSearchParams(),
    ): DemoResult | null {
        if (path === ApiPaths.DEMO.MANAGED_COURSES && method === 'GET') {
            if (!user) return unauthorized();
            return user.role === 'ADMIN' ? this.list(() => true) : denied();
        }
        if (path === '/courses' && method === 'GET') {
            return this.list((course) => course.isPublished);
        }
        if (path === '/courses' && method === 'POST') {
            if (!user) return unauthorized();
            const parsed = CreateSchema.safeParse(body);
            if (!parsed.success) return invalid();
            if (parsed.data.isPublished && user.role !== 'ADMIN') return denied();
            if (this.data.courses.some((course) => course.slug === parsed.data.slug)) {
                return conflict();
            }
            const date = new Date().toISOString();
            const course: StoredCourse = {
                ...parsed.data,
                id: crypto.randomUUID(),
                ownerId: user.userId,
                priceMinor: parsed.data.priceMinor ?? 0,
                isPublished: parsed.data.isPublished ?? false,
                status: parsed.data.isPublished ? 'PUBLISHED' : 'DRAFT',
                createdAt: date,
                updatedAt: date,
            };
            this.data.courses.push(course);
            return this.changed(course, 201);
        }
        if (method === 'GET' && path === '/courses/me/owned') {
            return user ? this.list((course) => course.ownerId === user.userId) : unauthorized();
        }
        if (method === 'GET' && path === '/courses/me/library') {
            return user
                ? this.list((course) => course.isPublished && this.hasAccess(course, user))
                : unauthorized();
        }
        if (method === 'GET' && path === '/courses/moderation/pending') {
            if (!user) return unauthorized();
            return user.role === 'ADMIN'
                ? this.list((course) => courseStatusOf(course) === 'PENDING_REVIEW')
                : denied();
        }

        if (method === 'GET' && path === '/analytics/summary') {
            return demoAnalytics(this.data, user, query);
        }
        const certificate = this.certificates.handle(method, path, user);
        if (certificate) return certificate;
        const support = this.support.handle(method, path, body, user, query);
        if (support) return support;
        const newsletter = this.newsletter.handle(method, path, body, user);
        if (newsletter) return newsletter;

        const article = this.articles.handle(method, path, body, user, query);
        if (article) return article;

        const review = this.reviews.handle(method, path, body, user, query);
        if (review) return review;

        const comments = this.comments.handle(method, path, body, user);
        if (comments) return comments;

        const learning = this.learning.handle(method, path, body, user);
        if (learning) return learning;

        const edit = this.editor.handle(method, path, body, user);
        if (edit) return edit;

        const lessonMatch = /^\/courses\/([^/]+)\/lessons\/([^/]+)$/.exec(path);
        if (method === 'GET' && lessonMatch?.[1] && lessonMatch[2]) {
            const course = this.data.courses.find((item) => item.slug === lessonMatch[1]);
            if (!course || !this.visible(course, user)) return missing();
            const lesson = this.data.lessons.find(
                (item) => item.id === lessonMatch[2] && item.courseId === course.id,
            );
            if (!lesson) return missing();
            if (!lesson.isFree && !this.fullAccess(course, user)) {
                return user ? denied() : unauthorized();
            }
            return ok(
                LessonDetailSchema.parse({
                    ...lesson,
                    isCompleted: user ? this.learning.completed(lesson.id, user.userId) : undefined,
                }),
            );
        }

        const match = /^\/courses\/([^/]+)(?:\/(moderation|demo-purchase))?$/.exec(path);
        if (!match?.[1]) return null;
        const key = match[1];
        const action = match[2];
        if (method === 'GET' && !action) {
            const course = this.data.courses.find((item) => item.slug === key);
            return course && this.visible(course, user) ? this.skeleton(course, user) : missing();
        }
        if (!user) return unauthorized();
        const course = this.data.courses.find((item) => item.id === key);
        if (!course) return missing();

        if (method === 'POST' && action === 'demo-purchase') {
            if (this.openPreview) return missing();
            if (user.role !== 'USER') return denied();
            if (courseStatusOf(course) !== 'PUBLISHED') return missing();
            if (course.ownerId === user.userId) return denied();
            if (!this.hasAccess(course, user)) {
                this.data.access.push({ courseId: course.id, userId: user.userId });
                this.save();
            }
            return ok({ courseId: course.id, hasAccess: true });
        }

        if (!this.manages(course, user)) return missing();
        if (method === 'POST' && action === 'moderation') {
            const parsed = ActionSchema.safeParse(body);
            if (!parsed.success) return invalid();
            const current = courseStatusOf(course);
            let status: CourseStatus;
            switch (parsed.data.action) {
                case 'SUBMIT':
                    if (course.ownerId !== user.userId) return denied();
                    if (
                        !canAuthorEdit(course) ||
                        !this.data.lessons.some((lesson) => lesson.courseId === course.id)
                    ) {
                        return conflict();
                    }
                    status = 'PENDING_REVIEW';
                    break;
                case 'WITHDRAW':
                    if (course.ownerId !== user.userId) return denied();
                    if (current !== 'PENDING_REVIEW') return conflict();
                    status = 'DRAFT';
                    break;
                case 'APPROVE':
                case 'REJECT':
                    if (user.role !== 'ADMIN') return denied();
                    if (current !== 'PENDING_REVIEW') return conflict();
                    status = parsed.data.action === 'APPROVE' ? 'PUBLISHED' : 'REJECTED';
                    break;
            }
            course.status = status;
            course.isPublished = status === 'PUBLISHED';
            return this.changed(course);
        }

        if (action) return null;
        if (user.role !== 'ADMIN' && !canAuthorEdit(course)) return denied();
        if (method === 'PATCH') {
            const parsed = UpdateSchema.safeParse(body);
            if (!parsed.success) return invalid();
            const { isPublished, ...fields } = parsed.data;
            if (isPublished === true && user.role !== 'ADMIN') return denied();
            if (
                fields.slug &&
                this.data.courses.some((item) => item.id !== course.id && item.slug === fields.slug)
            ) {
                return conflict();
            }
            Object.assign(course, fields);
            if (isPublished !== undefined && user.role === 'ADMIN') {
                course.isPublished = isPublished;
                course.status = isPublished ? 'PUBLISHED' : 'DRAFT';
            }
            return this.changed(course);
        }
        if (method === 'DELETE') {
            this.data.courses = this.data.courses.filter((item) => item.id !== key);
            this.data.sections = this.data.sections.filter((item) => item.courseId !== key);
            this.data.lessons = this.data.lessons.filter((item) => item.courseId !== key);
            this.data.access = this.data.access.filter((item) => item.courseId !== key);
            this.save();
            return ok(null, 204);
        }
        return null;
    }

    private list(predicate: (course: StoredCourse) => boolean): DemoResult {
        return ok(
            this.data.courses
                .filter(predicate)
                .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
                .map((course) => CourseListItemSchema.parse(course)),
        );
    }

    private manages(course: StoredCourse, user: UserProfile | null): boolean {
        return !!user && (user.role === 'ADMIN' || user.userId === course.ownerId);
    }

    private visible(course: StoredCourse, user: UserProfile | null): boolean {
        return course.isPublished || this.manages(course, user);
    }

    private hasAccess(course: StoredCourse, user: UserProfile): boolean {
        return this.data.access.some(
            (entry) => entry.courseId === course.id && entry.userId === user.userId,
        );
    }

    private fullAccess(course: StoredCourse, user: UserProfile | null): boolean {
        return (
            (this.openPreview && course.isPublished) ||
            this.manages(course, user) ||
            (!!user && this.hasAccess(course, user))
        );
    }

    private skeleton(course: StoredCourse, user: UserProfile | null): DemoResult {
        const lessons = this.data.lessons
            .filter((lesson) => lesson.courseId === course.id)
            .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
        const project = (lesson: LessonEntity): CourseSkeletonLesson => ({
            ...lesson,
            isReady: !!lesson.videoUrl || !!lesson.block?.data.content.trim(),
            block: lesson.isFree || this.fullAccess(course, user) ? lesson.block : null,
            articles: this.articles.codes(lesson.id, user),
            isCompleted: user ? this.learning.completed(lesson.id, user.userId) : undefined,
        });
        const sections = this.data.sections
            .filter((section) => section.courseId === course.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
            .map((section) => ({
                ...section,
                moduleNumber:
                    section.lessonFrom === null ? null : formatModuleNumber(section.orderIndex),
                lessons: lessons.filter((lesson) => lesson.sectionId === section.id).map(project),
            }));
        return ok(
            CourseSkeletonSchema.parse({
                ...course,
                ownerId: this.manages(course, user) ? course.ownerId : undefined,
                sections,
                unsectionedLessons: lessons.filter((lesson) => !lesson.sectionId).map(project),
            }),
        );
    }

    private changed(course: StoredCourse, status = 200): DemoResult {
        course.updatedAt = new Date().toISOString();
        this.save();
        return ok({ ...course }, status);
    }

    private save(): void {
        const lessonIds = new Set(this.data.lessons.map((lesson) => lesson.id));
        this.data.progress = this.data.progress.filter((entry) => lessonIds.has(entry.lessonId));
        this.data.likes = this.data.likes.filter((entry) => lessonIds.has(entry.lessonId));
        this.data.positions = this.data.positions.filter((entry) => lessonIds.has(entry.lessonId));
        this.data.comments = this.data.comments.filter((entry) => lessonIds.has(entry.lessonId));
        const courseIds = new Set(this.data.courses.map((course) => course.id));
        this.data.reviews = this.data.reviews.filter((entry) => courseIds.has(entry.courseId));
        this.data.certificates = this.data.certificates.filter((entry) =>
            courseIds.has(entry.courseId),
        );
        this.data.articles = this.data.articles.filter(
            (entry) => !entry.lessonIds.length || entry.lessonIds.some((id) => lessonIds.has(id)),
        );
        for (const entry of this.data.articles) {
            entry.lessonIds = entry.lessonIds.filter((id) => lessonIds.has(id));
        }
        const articleIds = new Set(this.data.articles.map((entry) => entry.article.id));
        this.data.articleLikes = this.data.articleLikes.filter((entry) =>
            articleIds.has(entry.articleId),
        );
        saveDemoCourses(this.storage, this.data, this.scenario);
    }
}
