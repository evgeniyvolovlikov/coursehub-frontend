import * as z from 'zod';

import {
    COMMENT_BODY_MAX_LENGTH,
    CommentAuthor,
    CommentThread,
    LessonComment,
} from '../contracts/comment.contract';
import { AppNotification } from '../contracts/notification.contract';
import { UserProfile } from '../contracts/profile.contract';
import { StoredComment } from './demo-comment-data';
import { DemoCourseData } from './demo-course-data';
import { DemoResult, denied, invalid, missing, ok, unauthorized } from './demo-result';
import { demoProfile } from './demo-session';

const BodySchema = z.strictObject({
    body: z.string().trim().min(1).max(COMMENT_BODY_MAX_LENGTH),
});
const accounts = (['student', 'author', 'admin'] as const).map(demoProfile);

function authorOf(id: string): CommentAuthor | null {
    const user = accounts.find((account) => account.userId === id);
    return user ? { id, username: user.username, avatarUrl: null } : null;
}

/** Discussion and reply notifications are local synthetic data, not a shared social service. */
export class DemoComments {
    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
        private readonly openPreview: boolean,
    ) {}

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
    ): DemoResult | null {
        if (path === '/notifications' || path.startsWith('/notifications/')) {
            return this.notifications(method, path, user);
        }

        const lessonRoute = /^\/courses\/lessons\/([^/]+)\/comments$/.exec(path);
        if (lessonRoute?.[1]) {
            const lessonId = lessonRoute[1];
            if (!this.visible(lessonId, user)) return missing();
            if (method === 'GET') {
                const roots = this.data.comments
                    .filter(
                        (comment) =>
                            comment.lessonId === lessonId &&
                            comment.parentId === null &&
                            this.listed(comment, user),
                    )
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
                return ok({
                    items: roots.map((root) => this.thread(root, user)),
                    nextCursor: null,
                });
            }
            if (method === 'POST') {
                if (!user) return unauthorized();
                return this.create(lessonId, null, body, user);
            }
            return null;
        }

        const route = /^\/comments\/([^/]+)(?:\/(replies|thread|like|restore))?$/.exec(path);
        if (!route?.[1]) return null;
        const comment = this.find(route[1]);
        if (!comment || !this.visible(comment.lessonId, user)) return missing();
        const action = route[2];
        if (!this.listed(comment, user)) return missing();

        if (method === 'GET') {
            const root = this.find(comment.parentId ?? comment.id);
            if (!root || !this.listed(root, user)) return missing();
            if (action === 'thread') return ok(this.thread(root, user));
            if (action === 'replies') {
                return ok({
                    items: this.replies(root.id, user).map((reply) => this.view(reply, user)),
                    nextCursor: null,
                });
            }
            return null;
        }
        if (!user) return unauthorized();
        const permissions = this.view(comment, user).permissions;

        if (method === 'POST' && action === 'replies') {
            if (!permissions.canReply) return denied();
            return this.create(comment.lessonId, comment, body, user);
        }
        if (method === 'PATCH' && !action) {
            if (!permissions.canEdit) return denied();
            const parsed = BodySchema.safeParse(body);
            if (!parsed.success) return invalid();
            comment.body = parsed.data.body;
            comment.editedAt = new Date().toISOString();
            this.save();
            return ok(this.view(comment, user));
        }
        if (method === 'DELETE' && !action) {
            if (!permissions.canDelete) return denied();
            comment.status = comment.authorId === user.userId ? 'DELETED' : 'HIDDEN';
            if (comment.status === 'DELETED') comment.body = '';
            this.save();
            return ok({ comment: this.listed(comment, user) ? this.view(comment, user) : null });
        }
        if (method === 'POST' && action === 'restore') {
            if (!permissions.canRestore) return denied();
            comment.status = 'PUBLISHED';
            this.save();
            return ok(this.view(comment, user));
        }
        if (action === 'like' && (method === 'PUT' || method === 'DELETE')) {
            if (method === 'PUT' && comment.status !== 'PUBLISHED') return denied();
            comment.likedBy = comment.likedBy.filter((id) => id !== user.userId);
            if (method === 'PUT') comment.likedBy.push(user.userId);
            this.save();
            return ok({
                likesCount: comment.likedBy.length,
                likedByMe: comment.likedBy.includes(user.userId),
            });
        }
        return null;
    }

    private visible(lessonId: string, user: UserProfile | null): boolean {
        const lesson = this.data.lessons.find((item) => item.id === lessonId);
        const course = this.data.courses.find((item) => item.id === lesson?.courseId);
        if (!lesson || !course) return false;
        if (user?.role === 'ADMIN' || (user && course.ownerId === user.userId)) return true;
        return (
            course.isPublished &&
            (this.openPreview ||
                lesson.isFree ||
                this.data.access.some(
                    (item) => item.courseId === course.id && item.userId === user?.userId,
                ))
        );
    }

    private find(id: string): StoredComment | undefined {
        return this.data.comments.find((comment) => comment.id === id);
    }

    private replies(rootId: string, user: UserProfile | null): StoredComment[] {
        return this.data.comments
            .filter(
                (comment) =>
                    comment.parentId === rootId &&
                    (comment.status === 'PUBLISHED' ||
                        (comment.status === 'HIDDEN' && user?.role === 'ADMIN')),
            )
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }

    private listed(comment: StoredComment, user: UserProfile | null): boolean {
        return (
            comment.status === 'PUBLISHED' ||
            (comment.status === 'HIDDEN' && user?.role === 'ADMIN') ||
            (comment.parentId === null && this.replies(comment.id, user).length > 0)
        );
    }

    private view(comment: StoredComment, user: UserProfile | null): LessonComment {
        const own = !!user && comment.authorId === user.userId;
        const admin = user?.role === 'ADMIN';
        const published = comment.status === 'PUBLISHED';
        const bodyVisible = published || (admin && comment.status === 'HIDDEN');
        const target = comment.replyToId ? this.find(comment.replyToId) : undefined;
        return {
            id: comment.id,
            lessonId: comment.lessonId,
            parentId: comment.parentId,
            replyTo: target
                ? {
                      id: target.id,
                      username:
                          target.status === 'PUBLISHED'
                              ? (authorOf(target.authorId)?.username ?? null)
                              : null,
                  }
                : null,
            author: bodyVisible ? authorOf(comment.authorId) : null,
            body: bodyVisible ? comment.body : null,
            status: comment.status,
            likesCount: comment.likedBy.length,
            likedByMe: !!user && comment.likedBy.includes(user.userId),
            repliesCount: comment.parentId === null ? this.replies(comment.id, null).length : 0,
            editedAt: comment.editedAt,
            createdAt: comment.createdAt,
            permissions: {
                canReply: published && !!user,
                canEdit: published && own,
                canDelete: published && (own || admin),
                canRestore: admin && comment.status === 'HIDDEN',
            },
        };
    }

    private thread(root: StoredComment, user: UserProfile | null): CommentThread {
        return {
            ...this.view(root, user),
            replies: this.replies(root.id, user).map((reply) => this.view(reply, user)),
            repliesCursor: null,
        };
    }

    private create(
        lessonId: string,
        target: StoredComment | null,
        body: unknown,
        user: UserProfile,
    ): DemoResult {
        const parsed = BodySchema.safeParse(body);
        if (!parsed.success) return invalid();
        const comment: StoredComment = {
            id: crypto.randomUUID(),
            lessonId,
            authorId: user.userId,
            parentId: target ? (target.parentId ?? target.id) : null,
            replyToId: target?.id ?? null,
            body: parsed.data.body,
            status: 'PUBLISHED',
            createdAt: new Date().toISOString(),
            editedAt: null,
            likedBy: [],
            readBy: [],
        };
        this.data.comments.push(comment);
        this.save();
        return ok(this.view(comment, user), 201);
    }

    private notifications(method: string, path: string, user: UserProfile | null): DemoResult {
        if (!user) return unauthorized();
        const items: AppNotification[] = this.data.comments
            .filter((comment) => {
                const target = comment.replyToId ? this.find(comment.replyToId) : undefined;
                return (
                    comment.status === 'PUBLISHED' &&
                    comment.authorId !== user.userId &&
                    target?.authorId === user.userId &&
                    this.visible(comment.lessonId, user)
                );
            })
            .flatMap((comment): AppNotification[] => {
                const lesson = this.data.lessons.find((item) => item.id === comment.lessonId);
                const course = this.data.courses.find((item) => item.id === lesson?.courseId);
                if (!lesson || !course) return [];
                return [
                    {
                        id: comment.id,
                        type: 'COMMENT_REPLY',
                        isRead: comment.readBy.includes(user.userId),
                        createdAt: comment.createdAt,
                        actor: authorOf(comment.authorId),
                        lesson: {
                            id: lesson.id,
                            number: lesson.sequenceOrder,
                            title: lesson.title,
                            courseSlug: course.slug,
                        },
                        comment: { id: comment.id, excerpt: comment.body.slice(0, 160) },
                    },
                ];
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        if (method === 'GET' && path === '/notifications') {
            return ok({ items, nextCursor: null });
        }
        if (method === 'GET' && path === '/notifications/unread-count') {
            return ok({ unreadCount: items.filter((item) => !item.isRead).length });
        }
        if (method === 'POST') {
            const id = /^\/notifications\/([^/]+)\/read$/.exec(path)?.[1];
            const all = path === '/notifications/read-all';
            if (!all && !items.some((item) => item.id === id)) return missing();
            const ids = new Set(
                items.filter((item) => all || item.id === id).map((item) => item.id),
            );
            for (const comment of this.data.comments) {
                if (ids.has(comment.id) && !comment.readBy.includes(user.userId)) {
                    comment.readBy.push(user.userId);
                }
            }
            this.save();
            return ok({
                unreadCount: items.filter((item) => !item.isRead && !ids.has(item.id)).length,
            });
        }
        return missing();
    }
}
