import { afterEach, describe, expect, it } from 'vitest';

import { CommentSchema, LessonCommentPageSchema } from '../contracts/comment.contract';
import {
    NotificationPageSchema,
    UnreadNotificationsCountSchema,
} from '../contracts/notification.contract';
import { DEMO_COURSES_KEY, seedDemoCourses } from './demo-course-data';
import { DemoCourses } from './demo-courses';
import { demoProfile } from './demo-session';

const student = demoProfile('student');
const author = demoProfile('author');
const admin = demoProfile('admin');
const seed = seedDemoCourses();
const lesson = seed.lessons[0]!;
const path = '/courses/lessons/' + lesson.id + '/comments';

describe('demo comments and notifications', () => {
    afterEach(() => localStorage.removeItem(DEMO_COURSES_KEY));

    it('supports a local conversation with ownership, moderation and private notifications', () => {
        const api = new DemoCourses(localStorage, true);
        expect(api.handle('POST', path, { body: 'Question' }, null)?.status).toBe(401);
        const root = CommentSchema.parse(
            api.handle('POST', path, { body: 'Question' }, student)?.body,
        );
        const rootPath = '/comments/' + root.id;
        expect(api.handle('PATCH', rootPath, { body: 'Other' }, author)?.status).toBe(403);
        const reply = CommentSchema.parse(
            api.handle('POST', rootPath + '/replies', { body: 'Answer' }, author)?.body,
        );
        expect(reply.parentId).toBe(root.id);
        const replyPath = '/comments/' + reply.id;
        expect(api.handle('PUT', replyPath + '/like', {}, student)?.body).toMatchObject({
            likesCount: 1,
        });
        expect(api.handle('PUT', replyPath + '/like', {}, student)?.body).toMatchObject({
            likesCount: 1,
        });

        const restored = new DemoCourses(localStorage, true);
        const list = LessonCommentPageSchema.parse(
            restored.handle('GET', path, null, student)?.body,
        );
        expect(list.items.find((item) => item.id === root.id)?.replies[0]?.id).toBe(reply.id);
        const notifications = NotificationPageSchema.parse(
            restored.handle('GET', '/notifications', null, student)?.body,
        );
        expect(notifications.items.some((item) => item.id === reply.id && !item.isRead)).toBe(true);
        expect(
            restored.handle('POST', '/notifications/' + reply.id + '/read', {}, author)?.status,
        ).toBe(404);
        expect(
            restored.handle('POST', '/notifications/' + reply.id + '/read', {}, student)?.status,
        ).toBe(200);
        const unread = UnreadNotificationsCountSchema.parse(
            restored.handle('GET', '/notifications/unread-count', null, student)?.body,
        );
        expect(unread.unreadCount).toBe(1); // initial synthetic reply remains unread
        expect(restored.handle('DELETE', replyPath, null, student)?.status).toBe(403);
        expect(restored.handle('DELETE', replyPath, null, admin)?.status).toBe(200);
        expect(restored.handle('GET', replyPath + '/thread', null, student)?.status).toBe(404);
        expect(restored.handle('POST', replyPath + '/restore', {}, admin)?.status).toBe(200);
        expect(restored.handle('DELETE', rootPath, null, student)?.status).toBe(200);
        const guest = LessonCommentPageSchema.parse(restored.handle('GET', path, null, null)?.body);
        expect(guest.items.find((item) => item.id === root.id)?.body).toBeNull();
    });

    it('does not expose comments for a private course to students', () => {
        const api = new DemoCourses(null, true);
        const draft = seed.courses.find((item) => !item.isPublished)!;
        const privateLesson = seed.lessons.find((item) => item.courseId === draft.id)!;
        const route = '/courses/lessons/' + privateLesson.id + '/comments';
        expect(api.handle('GET', route, null, student)?.status).toBe(404);
        expect(api.handle('POST', route, { body: 'Private' }, admin)?.status).toBe(201);
        expect(api.handle('GET', route, null, null)?.status).toBe(404);
    });
});
