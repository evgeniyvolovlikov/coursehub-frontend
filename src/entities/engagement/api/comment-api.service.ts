import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    CommentLikeSummary,
    CommentLikeSummarySchema,
    CommentRepliesPage,
    CommentRepliesPageSchema,
    CommentSchema,
    CommentThread,
    CommentThreadSchema,
    LessonComment,
    LessonCommentPage,
    LessonCommentPageSchema,
    RemoveCommentResult,
    RemoveCommentResultSchema,
} from '@shared/api/contracts';

/**
 * comments.controller.ts: читать — всем, остальное — вошедшим (401 гостю).
 * Ответы на запись — свежий комментарий: клиент кладёт его в ленту вместо своего черновика.
 */
@Injectable({ providedIn: 'root' })
export class CommentApiService extends BaseApiService {
    listLessonComments(lessonId: string, cursor: string | null): Observable<LessonCommentPage> {
        return this.get(ApiPaths.COURSES.LESSON_COMMENTS(lessonId), LessonCommentPageSchema, {
            cursor,
        });
    }

    listReplies(commentId: string, cursor: string | null): Observable<CommentRepliesPage> {
        return this.get(ApiPaths.COMMENTS.REPLIES(commentId), CommentRepliesPageSchema, {
            cursor,
        });
    }

    /** Ветка до комментария включительно: переход из уведомления */
    getThread(commentId: string): Observable<CommentThread> {
        return this.get(ApiPaths.COMMENTS.THREAD(commentId), CommentThreadSchema);
    }

    create(lessonId: string, body: string): Observable<LessonComment> {
        return this.post(ApiPaths.COURSES.LESSON_COMMENTS(lessonId), { body }, CommentSchema);
    }

    reply(commentId: string, body: string): Observable<LessonComment> {
        return this.post(ApiPaths.COMMENTS.REPLIES(commentId), { body }, CommentSchema);
    }

    edit(commentId: string, body: string): Observable<LessonComment> {
        return this.patch(ApiPaths.COMMENTS.BY_ID(commentId), { body }, CommentSchema);
    }

    remove(commentId: string): Observable<RemoveCommentResult> {
        return this.deleteWithResponse(
            ApiPaths.COMMENTS.BY_ID(commentId),
            RemoveCommentResultSchema,
        );
    }

    restore(commentId: string): Observable<LessonComment> {
        return this.post(ApiPaths.COMMENTS.RESTORE(commentId), {}, CommentSchema);
    }

    setLike(commentId: string, liked: boolean): Observable<CommentLikeSummary> {
        const path = ApiPaths.COMMENTS.LIKE(commentId);
        return liked
            ? this.put(path, {}, CommentLikeSummarySchema)
            : this.deleteWithResponse(path, CommentLikeSummarySchema);
    }
}
