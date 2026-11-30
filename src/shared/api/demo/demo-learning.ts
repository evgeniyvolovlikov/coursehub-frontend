import * as z from 'zod';

import { formatModuleNumber } from '../contracts/curriculum.contract';
import { EngagementSummary, MyLikes } from '../contracts/engagement.contract';
import { LessonEntity } from '../contracts/lesson.contract';
import { CourseResume, LessonPosition } from '../contracts/playback.contract';
import { UserProfile } from '../contracts/profile.contract';
import { DemoCourseData, StoredCourse } from './demo-course-data';
import { DemoResult, denied, invalid, missing, ok, unauthorized } from './demo-result';

const PositionSchema = z.strictObject({
    positionSeconds: z.number().int().min(0).max(86400),
    durationSeconds: z.number().int().min(1).max(86400).nullable(),
});

type Position = DemoCourseData['positions'][number];

function resumeSeconds(position: Position): number | null {
    if (position.positionSeconds < 5 || watchedToEnd(position)) return null;
    return position.positionSeconds;
}

function watchedToEnd(position: Position): boolean {
    return (
        position.durationSeconds !== null &&
        position.positionSeconds > position.durationSeconds - 15
    );
}

/** Local learning state: no analytics, external requests or real user identities. */
export class DemoLearning {
    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
        private readonly openPreview = false,
    ) {}

    completed(lessonId: string, userId: string): boolean {
        return this.data.progress.some(
            (entry) => entry.lessonId === lessonId && entry.userId === userId,
        );
    }

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
    ): DemoResult | null {
        if (method === 'GET' && path === '/likes/me') {
            return user ? ok(this.myLikes(user)) : unauthorized();
        }
        const courseMatch = /^\/courses\/([^/]+)\/(progress|resume)$/.exec(path);
        if (method === 'GET' && courseMatch?.[1] && courseMatch[2]) {
            if (!user) return unauthorized();
            const course = this.data.courses.find((entry) => entry.slug === courseMatch[1]);
            if (!course || !this.visible(course, user)) return missing();
            return courseMatch[2] === 'progress'
                ? this.progress(course, user)
                : ok(this.resume(course, user));
        }

        const lessonRoute =
            /^\/courses\/lessons\/([^/]+)\/(progress|position|engagement|like|view)$/;
        const match = lessonRoute.exec(path);
        if (!match?.[1] || !match[2]) return null;
        const action = match[2];
        const lesson = this.data.lessons.find((entry) => entry.id === match[1]);
        const course = this.data.courses.find((entry) => entry.id === lesson?.courseId);
        if (action === 'engagement' && method === 'GET') {
            if (!lesson || !course || !this.visible(course, user)) return missing();
            return ok(this.engagement(lesson.id, user));
        }
        if (!user) return unauthorized();
        if (!lesson || !course || !this.visible(course, user)) return missing();

        if (action === 'like' && (method === 'PUT' || method === 'DELETE')) {
            return this.like(lesson.id, user, method === 'PUT');
        }
        if (action === 'view' && method === 'PUT') {
            // Demo deliberately does not record views or analytics.
            return ok(this.engagement(lesson.id, user));
        }
        if (!this.playable(lesson, user)) return denied();
        if (action === 'progress' && method === 'POST') {
            return this.toggle(lesson.id, user.userId);
        }
        if (action === 'position' && method === 'GET') {
            return ok(this.position(lesson.id, user.userId));
        }
        if (action === 'position' && method === 'PUT') {
            return this.savePosition(lesson, user.userId, body);
        }
        return null;
    }

    private visible(course: StoredCourse, user: UserProfile | null): boolean {
        return course.isPublished || user?.role === 'ADMIN';
    }

    private playable(lesson: LessonEntity, user: UserProfile): boolean {
        return (
            (this.openPreview &&
                this.data.courses.some(
                    (course) => course.id === lesson.courseId && course.isPublished,
                )) ||
            lesson.isFree ||
            user.role === 'ADMIN' ||
            this.data.access.some(
                (entry) => entry.courseId === lesson.courseId && entry.userId === user.userId,
            )
        );
    }

    private progress(course: StoredCourse, user: UserProfile): DemoResult {
        const lessons = this.data.lessons.filter((lesson) => lesson.courseId === course.id);
        const completed = lessons.filter((lesson) => this.completed(lesson.id, user.userId));
        return ok({
            courseId: course.id,
            courseSlug: course.slug,
            courseTitle: course.title,
            totalLessons: lessons.length,
            completedLessons: completed.length,
            percentage: lessons.length ? Math.round((completed.length / lessons.length) * 100) : 0,
        });
    }

    private toggle(lessonId: string, userId: string): DemoResult {
        const completed = !this.completed(lessonId, userId);
        if (completed) {
            this.data.progress.push({ lessonId, userId });
        } else {
            this.data.progress = this.data.progress.filter(
                (entry) => entry.lessonId !== lessonId || entry.userId !== userId,
            );
        }
        this.save();
        return ok({ completed });
    }

    private position(lessonId: string, userId: string): LessonPosition {
        const entry = this.data.positions.find(
            (item) => item.lessonId === lessonId && item.userId === userId,
        );
        return {
            lessonId,
            positionSeconds: entry?.positionSeconds ?? 0,
            durationSeconds: entry?.durationSeconds ?? null,
            resumeSeconds: entry ? resumeSeconds(entry) : null,
            updatedAt: entry?.updatedAt ?? null,
        };
    }

    private savePosition(lesson: LessonEntity, userId: string, body: unknown): DemoResult {
        const parsed = PositionSchema.safeParse(body);
        if (!parsed.success) return invalid();
        const durationSeconds =
            lesson.durationSeconds > 0 ? lesson.durationSeconds : parsed.data.durationSeconds;
        const positionSeconds = Math.min(parsed.data.positionSeconds, durationSeconds ?? 86400);
        this.data.positions = this.data.positions.filter(
            (entry) => entry.lessonId !== lesson.id || entry.userId !== userId,
        );
        this.data.positions.push({
            lessonId: lesson.id,
            userId,
            durationSeconds,
            positionSeconds,
            updatedAt: new Date().toISOString(),
        });
        this.save();
        return ok(null, 204);
    }

    private resume(course: StoredCourse, user: UserProfile): CourseResume {
        const lessons = this.data.lessons
            .filter((lesson) => lesson.courseId === course.id)
            .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
        const positions = this.data.positions
            .filter(
                (entry) =>
                    entry.userId === user.userId &&
                    lessons.some(
                        (lesson) => lesson.id === entry.lessonId && this.playable(lesson, user),
                    ),
            )
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        const latest = positions[0];
        const lesson = lessons.find((entry) => entry.id === latest?.lessonId);
        if (latest && lesson && !watchedToEnd(latest)) {
            return {
                state: 'IN_PROGRESS',
                lesson: this.lessonRef(lesson),
                resumeSeconds: resumeSeconds(latest),
                updatedAt: latest.updatedAt,
            };
        }
        // Text lessons use completion marks rather than video playback positions.
        const next = latest
            ? lessons.find((entry) => entry.sequenceOrder > (lesson?.sequenceOrder ?? 0))
            : lessons.find((entry) => !this.completed(entry.id, user.userId));
        const started = !!latest || lessons.some((entry) => this.completed(entry.id, user.userId));
        const updatedAt = latest?.updatedAt ?? null;
        if (!started) {
            return { state: 'NOT_STARTED', lesson: null, resumeSeconds: null, updatedAt };
        }
        if (next) {
            return {
                state: 'NEXT_LESSON',
                lesson: this.lessonRef(next),
                resumeSeconds: null,
                updatedAt,
            };
        }
        const last = lessons.at(-1);
        return {
            state: 'COMPLETED_LAST',
            lesson: last ? this.lessonRef(last) : null,
            resumeSeconds: null,
            updatedAt,
        };
    }

    private lessonRef(lesson: LessonEntity): NonNullable<CourseResume['lesson']> {
        return { id: lesson.id, title: lesson.title, sequenceOrder: lesson.sequenceOrder };
    }

    private engagement(lessonId: string, user: UserProfile | null): EngagementSummary {
        const likes = this.data.likes.filter((entry) => entry.lessonId === lessonId);
        return {
            viewsCount: 0,
            likesCount: likes.length,
            commentsCount: this.data.comments.filter(
                (comment) => comment.lessonId === lessonId && comment.status === 'PUBLISHED',
            ).length,
            likedByMe: likes.some((entry) => entry.userId === user?.userId),
            viewedByMe: false,
        };
    }

    private like(lessonId: string, user: UserProfile, liked: boolean): DemoResult {
        if (user.role !== 'ADMIN') {
            this.data.likes = this.data.likes.filter(
                (entry) => entry.lessonId !== lessonId || entry.userId !== user.userId,
            );
            if (liked) {
                this.data.likes.push({
                    lessonId,
                    userId: user.userId,
                    likedAt: new Date().toISOString(),
                });
            }
            this.save();
        }
        return ok(this.engagement(lessonId, user));
    }

    private myLikes(user: UserProfile): MyLikes {
        const items = this.data.likes
            .filter((entry) => entry.userId === user.userId)
            .sort((a, b) => b.likedAt.localeCompare(a.likedAt))
            .flatMap((entry) => {
                const lesson = this.data.lessons.find((item) => item.id === entry.lessonId);
                const course = this.data.courses.find((item) => item.id === lesson?.courseId);
                if (!lesson || !course?.isPublished) return [];
                const section = this.data.sections.find((item) => item.id === lesson.sectionId);
                return [
                    {
                        id: lesson.id,
                        number: lesson.sequenceOrder,
                        title: lesson.title,
                        durationSeconds: lesson.durationSeconds,
                        courseSlug: course.slug,
                        courseTitle: course.title,
                        moduleNumber:
                            section && section.lessonFrom !== null
                                ? formatModuleNumber(section.orderIndex)
                                : null,
                        likedAt: entry.likedAt,
                    },
                ];
            });
        const articles = this.data.articleLikes
            .filter((entry) => entry.userId === user.userId)
            .sort((a, b) => b.likedAt.localeCompare(a.likedAt))
            .flatMap((entry) => {
                const linked = this.data.articles.find(
                    (item) => item.article.id === entry.articleId,
                );
                if (!linked || linked.article.status !== 'PUBLISHED') return [];
                if (
                    linked.lessonIds.length &&
                    !this.data.lessons.some(
                        (lesson) =>
                            linked.lessonIds.includes(lesson.id) &&
                            this.data.courses.some(
                                (course) => course.id === lesson.courseId && course.isPublished,
                            ),
                    )
                )
                    return [];
                const { id, title, code, kind, readingTimeMinutes } = linked.article;
                return [{ id, title, code, kind, readingTimeMinutes, likedAt: entry.likedAt }];
            });
        return {
            lessons: { items: items.slice(0, 50), total: items.length },
            articles: { items: articles.slice(0, 50), total: articles.length },
        };
    }
}
