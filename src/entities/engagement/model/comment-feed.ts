import {
    CommentLikeSummary,
    CommentThread,
    LessonComment,
    RemoveCommentResult,
} from '@shared/api/contracts';
import type { TranslateFn } from '@shared/i18n';
import { formatRelativeTime } from '@shared/lib/time';

/**
 * Неизменяемые операции над лентой комментариев: стор применяет к ним ответы сервера.
 * Комментарий ищется и среди корней, и среди ответов — по id; ветка (replies, курсор)
 * у корня при замене сохраняется: сервер в ответе на мутацию её не присылает.
 */

const mergeUnique = <T extends { id: string }>(current: readonly T[], next: readonly T[]): T[] => {
    const known = new Set(current.map((item) => item.id));
    return [...current, ...next.filter((item) => !known.has(item.id))];
};

const mapComment = (
    threads: readonly CommentThread[],
    id: string,
    update: (comment: LessonComment) => LessonComment,
): CommentThread[] =>
    threads.map((thread) =>
        thread.id === id
            ? {
                  ...thread,
                  ...update(thread),
                  replies: thread.replies,
                  repliesCursor: thread.repliesCursor,
              }
            : thread.replies.some((reply) => reply.id === id)
              ? {
                    ...thread,
                    replies: thread.replies.map((reply) =>
                        reply.id === id ? update(reply) : reply,
                    ),
                }
              : thread,
    );

/** Следующая страница корней: без дублей, если между запросами появились новые */
export function appendThreads(
    threads: readonly CommentThread[],
    page: readonly CommentThread[],
): CommentThread[] {
    return mergeUnique(threads, page);
}

/** «Ещё ответы»: продолжение ветки; свой недавний ответ уже может быть в списке */
export function appendReplies(
    threads: readonly CommentThread[],
    rootId: string,
    replies: readonly LessonComment[],
    repliesCursor: string | null,
): CommentThread[] {
    return threads.map((thread) =>
        thread.id === rootId
            ? { ...thread, replies: mergeUnique(thread.replies, replies), repliesCursor }
            : thread,
    );
}

/**
 * Ветка, загруженная по ссылке из уведомления. Корень уже в ленте — дополняем его ответы
 * (без дублей) и берём курсор сервера; нет — ставим ветку наверх, чтобы ответ был виден.
 */
export function mergeThread(
    threads: readonly CommentThread[],
    thread: CommentThread,
): CommentThread[] {
    if (!threads.some((item) => item.id === thread.id)) return [thread, ...threads];
    return threads.map((item) =>
        item.id === thread.id
            ? {
                  ...thread,
                  replies: mergeUnique(item.replies, thread.replies),
                  repliesCursor: thread.repliesCursor,
              }
            : item,
    );
}

/** Новый корень — наверх ленты (новые сверху) */
export function prependThread(
    threads: readonly CommentThread[],
    comment: LessonComment,
): CommentThread[] {
    return [{ ...comment, replies: [], repliesCursor: null }, ...threads];
}

/** Новый ответ — в конец своей ветки, у корня +1 ответ */
export function addReply(threads: readonly CommentThread[], reply: LessonComment): CommentThread[] {
    return threads.map((thread) =>
        thread.id === reply.parentId
            ? {
                  ...thread,
                  repliesCount: thread.repliesCount + 1,
                  replies: mergeUnique(thread.replies, [reply]),
              }
            : thread,
    );
}

/** Правка, восстановление: свежая версия комментария с сервера */
export function replaceComment(
    threads: readonly CommentThread[],
    comment: LessonComment,
): CommentThread[] {
    return mapComment(threads, comment.id, () => comment);
}

/**
 * Удаление или скрытие. Сервер вернул заглушку — заменяем; null — комментарий ушёл из
 * ленты: корень — вместе с веткой, ответ — из ветки (у корня −1 ответ). Корень-заглушка,
 * у которого не осталось ответов, тоже уходит: так его покажет и сервер при перезагрузке.
 */
export function applyRemoval(
    threads: readonly CommentThread[],
    id: string,
    result: RemoveCommentResult,
): CommentThread[] {
    if (result.comment) return replaceComment(threads, result.comment);

    return threads.flatMap((thread): CommentThread[] => {
        if (thread.id === id) return [];
        if (!thread.replies.some((reply) => reply.id === id)) return [thread];

        const removedWasPublished = thread.replies.some(
            (reply) => reply.id === id && reply.status === 'PUBLISHED',
        );
        const next: CommentThread = {
            ...thread,
            replies: thread.replies.filter((reply) => reply.id !== id),
            repliesCount: Math.max(0, thread.repliesCount - (removedWasPublished ? 1 : 0)),
        };
        const orphanStub =
            next.status !== 'PUBLISHED' && next.body === null && next.repliesCount === 0;
        return orphanStub ? [] : [next];
    });
}

/** Лайк: оптимистично и затем значения сервера */
export function patchLike(
    threads: readonly CommentThread[],
    id: string,
    summary: CommentLikeSummary,
): CommentThread[] {
    return mapComment(threads, id, (comment) => ({ ...comment, ...summary }));
}

export function findComment(threads: readonly CommentThread[], id: string): LessonComment | null {
    for (const thread of threads) {
        if (thread.id === id) return thread;
        const reply = thread.replies.find((item) => item.id === id);
        if (reply) return reply;
    }
    return null;
}

/**
 * «@имя» — только у ответа на ответ: ответ на корень и так стоит в его ветке.
 * deletedLabel — подпись удалённого автора на языке интерфейса.
 */
export function replyMention(comment: LessonComment, deletedLabel: string): string | null {
    const target = comment.replyTo;
    if (!target || target.id === comment.parentId) return null;
    return target.username ?? deletedLabel;
}

// ─── Время ────────────────────────────────────────────────────────────────

/** «только что», «5 мин назад», «вчера», «12 окт.» — как во всех лентах приложения */
export function formatCommentTime(
    iso: string,
    translate: TranslateFn,
    lang: string,
    now: Date = new Date(),
): string {
    return formatRelativeTime(iso, translate, lang, now);
}
