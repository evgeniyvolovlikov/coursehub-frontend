import * as z from 'zod';

import { CommentStatusSchema } from '../contracts/comment.contract';
import { demoProfile } from './demo-session';

export const StoredCommentSchema = z.object({
    id: z.uuid(),
    lessonId: z.uuid(),
    authorId: z.uuid(),
    parentId: z.uuid().nullable(),
    replyToId: z.uuid().nullable(),
    body: z.string(),
    status: CommentStatusSchema,
    createdAt: z.iso.datetime(),
    editedAt: z.iso.datetime().nullable(),
    likedBy: z.array(z.uuid()),
    readBy: z.array(z.uuid()),
});

export type StoredComment = z.infer<typeof StoredCommentSchema>;

export function seedDemoComments(lessonId: string): StoredComment[] {
    const id = '00000000-0000-4000-8000-000000000801';
    return [
        {
            id,
            lessonId,
            authorId: demoProfile('student').userId,
            parentId: null,
            replyToId: null,
            body: 'Демонстрационный комментарий студента: здесь можно задать вопрос по уроку.',
            status: 'PUBLISHED',
            createdAt: '2026-01-01T10:00:00.000Z',
            editedAt: null,
            likedBy: [],
            readBy: [],
        },
        {
            id: '00000000-0000-4000-8000-000000000802',
            lessonId,
            authorId: demoProfile('author').userId,
            parentId: id,
            replyToId: id,
            body: 'Демонстрационный ответ автора: используйте этот раздел для обсуждения материала.',
            status: 'PUBLISHED',
            createdAt: '2026-01-01T11:00:00.000Z',
            editedAt: null,
            likedBy: [],
            readBy: [],
        },
    ];
}
