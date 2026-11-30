import { beforeEach, describe, expect, it } from 'vitest';

import { CommentThread, LessonComment } from '@shared/api/contracts';
import type { TranslateFn } from '@shared/i18n';

import { testTranslate } from '../../../testing/translate';
import {
    addReply,
    appendReplies,
    appendThreads,
    applyRemoval,
    findComment,
    formatCommentTime,
    mergeThread,
    patchLike,
    prependThread,
    replaceComment,
    replyMention,
} from './comment-feed';

const LESSON = '11111111-1111-4111-8111-111111111111';
const id = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const comment = (n: number, patch: Partial<LessonComment> = {}): LessonComment => ({
    id: id(n),
    lessonId: LESSON,
    parentId: null,
    replyTo: null,
    author: { id: id(900), username: 'anna', avatarUrl: null },
    body: `текст ${n}`,
    status: 'PUBLISHED',
    likesCount: 0,
    likedByMe: false,
    repliesCount: 0,
    editedAt: null,
    createdAt: '2026-10-20T10:00:00.000Z',
    permissions: { canReply: true, canEdit: true, canDelete: true, canRestore: false },
    ...patch,
});

const thread = (
    n: number,
    replies: LessonComment[] = [],
    cursor: string | null = null,
): CommentThread => ({
    ...comment(n, { repliesCount: replies.length }),
    replies,
    repliesCursor: cursor,
});

const reply = (n: number, root: number, patch: Partial<LessonComment> = {}): LessonComment =>
    comment(n, { parentId: id(root), replyTo: { id: id(root), username: 'anna' }, ...patch });

describe('comment-feed: операции над лентой', () => {
    it('новый корень — наверх, новый ответ — в конец своей ветки (+1 ответ)', () => {
        const feed = prependThread([thread(1)], comment(2));
        expect(feed.map((t) => t.id)).toEqual([id(2), id(1)]);

        const withReply = addReply(feed, reply(3, 1));
        expect(withReply[1]?.replies.map((r) => r.id)).toEqual([id(3)]);
        expect(withReply[1]?.repliesCount).toBe(1);
    });

    it('страницы и «ещё ответы» без дублей', () => {
        const feed = appendThreads([thread(1)], [thread(1), thread(2)]);
        expect(feed.map((t) => t.id)).toEqual([id(1), id(2)]);

        const root = [thread(1, [reply(2, 1)], 'cursor')];
        const more = appendReplies(root, id(1), [reply(2, 1), reply(3, 1)], null);
        expect(more[0]?.replies.map((r) => r.id)).toEqual([id(2), id(3)]);
        expect(more[0]?.repliesCursor).toBeNull();
    });

    it('замена корня сохраняет его ветку и курсор', () => {
        const feed = [thread(1, [reply(2, 1)], 'cursor')];
        const next = replaceComment(feed, comment(1, { body: 'правка', repliesCount: 1 }));
        expect(next[0]).toMatchObject({ body: 'правка', repliesCursor: 'cursor' });
        expect(next[0]?.replies).toHaveLength(1);
    });

    it('замена и лайк ответа внутри ветки', () => {
        const feed = [thread(1, [reply(2, 1)])];
        expect(replaceComment(feed, reply(2, 1, { body: 'ок' }))[0]?.replies[0]?.body).toBe('ок');
        expect(
            patchLike(feed, id(2), { likesCount: 3, likedByMe: true })[0]?.replies[0],
        ).toMatchObject({ likesCount: 3, likedByMe: true });
    });

    it('удаление: заглушка заменяет, null — убирает корень вместе с веткой', () => {
        const feed = [thread(1, [reply(2, 1)]), thread(3)];
        const stub = comment(1, { status: 'DELETED', body: null, repliesCount: 1 });
        expect(applyRemoval(feed, id(1), { comment: stub })[0]?.body).toBeNull();
        expect(applyRemoval(feed, id(3), { comment: null }).map((t) => t.id)).toEqual([id(1)]);
    });

    it('удалённый ответ уходит из ветки; заглушка без ответов уходит из ленты', () => {
        const live = [thread(1, [reply(2, 1), reply(3, 1)])];
        const afterReply = applyRemoval(live, id(2), { comment: null });
        expect(afterReply[0]?.replies.map((r) => r.id)).toEqual([id(3)]);
        expect(afterReply[0]?.repliesCount).toBe(1);

        const stubRoot: CommentThread = {
            ...comment(1, { status: 'DELETED', body: null, repliesCount: 1 }),
            replies: [reply(2, 1)],
            repliesCursor: null,
        };
        expect(applyRemoval([stubRoot], id(2), { comment: null })).toEqual([]);
    });

    it('ветка из уведомления: новая — наверх, известная — дополняется без дублей', () => {
        const feed = [thread(1, [reply(2, 1)], 'c1')];
        const loaded = thread(5, [reply(6, 5)]);
        expect(mergeThread(feed, loaded).map((t) => t.id)).toEqual([id(5), id(1)]);

        const deeper: CommentThread = {
            ...comment(1, { repliesCount: 3 }),
            replies: [reply(2, 1), reply(3, 1), reply(4, 1)],
            repliesCursor: null,
        };
        const merged = mergeThread(feed, deeper);
        expect(merged).toHaveLength(1);
        expect(merged[0]?.replies.map((r) => r.id)).toEqual([id(2), id(3), id(4)]);
        expect(merged[0]?.repliesCursor).toBeNull();
    });

    it('findComment ищет и среди ответов', () => {
        const feed = [thread(1, [reply(2, 1)])];
        expect(findComment(feed, id(2))?.parentId).toBe(id(1));
        expect(findComment(feed, id(9))).toBeNull();
    });
});

describe('replyMention', () => {
    const DELETED = 'удалённый пользователь';

    it('«@имя» только у ответа на ответ', () => {
        expect(replyMention(reply(2, 1), DELETED)).toBeNull();
        expect(
            replyMention(reply(3, 1, { replyTo: { id: id(2), username: 'boris' } }), DELETED),
        ).toBe('boris');
        expect(replyMention(reply(3, 1, { replyTo: { id: id(2), username: null } }), DELETED)).toBe(
            'удалённый пользователь',
        );
        expect(replyMention(comment(1), DELETED)).toBeNull();
    });
});

describe('formatCommentTime', () => {
    const now = new Date('2026-10-20T12:00:00.000Z');
    let t: TranslateFn;

    beforeEach(() => {
        t = testTranslate();
    });

    it.each([
        ['2026-10-20T11:59:30.000Z', 'только что'],
        ['2026-10-20T11:55:00.000Z', '5 мин назад'],
        ['2026-10-20T09:00:00.000Z', '3 ч назад'],
        ['2026-10-19T09:00:00.000Z', 'вчера'],
        ['2026-10-12T09:00:00.000Z', '12 окт.'],
        ['2025-03-01T09:00:00.000Z', '1 мар. 2025 г.'],
    ])('%s → %s', (iso, label) => {
        expect(formatCommentTime(iso, t, 'ru', now)).toBe(label);
    });
});
