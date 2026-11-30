import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    EngagementSummary,
    EngagementSummarySchema,
    EngagementTarget,
    MyLikes,
    MyLikesSchema,
    RecordLessonViewDto,
} from '@shared/api/contracts';

/**
 * engagement.controller.ts: GET …/engagement — публично; PUT/DELETE …/like и PUT …/view —
 * 401 гостю. Просмотр админа сервер принимает (200), но в счётчик не пишет.
 */
@Injectable({ providedIn: 'root' })
export class EngagementApiService extends BaseApiService {
    getSummary(target: EngagementTarget, id: string): Observable<EngagementSummary> {
        return this.get(
            target === 'LESSON'
                ? ApiPaths.COURSES.LESSON_ENGAGEMENT(id)
                : ApiPaths.ARTICLES.ENGAGEMENT(id),
            EngagementSummarySchema,
        );
    }

    /** Идемпотентно: liked — PUT, иначе DELETE; ответ — счётчики после изменения */
    setLike(target: EngagementTarget, id: string, liked: boolean): Observable<EngagementSummary> {
        const path =
            target === 'LESSON' ? ApiPaths.COURSES.LESSON_LIKE(id) : ApiPaths.ARTICLES.LIKE(id);
        return liked
            ? this.put(path, {}, EngagementSummarySchema)
            : this.deleteWithResponse(path, EngagementSummarySchema);
    }

    /** Порог min(30 с, 25%) уже набран; сервер проверит его ещё раз */
    recordLessonView(lessonId: string, dto: RecordLessonViewDto): Observable<EngagementSummary> {
        return this.put(ApiPaths.COURSES.LESSON_VIEW(lessonId), dto, EngagementSummarySchema);
    }

    /** «Понравилось» в профиле: лайкнутые уроки и статьи, новые сверху */
    myLikes(): Observable<MyLikes> {
        return this.get(ApiPaths.LIKES.MINE, MyLikesSchema);
    }

    /** Статья засчитывается сразу при открытии */
    recordArticleView(articleId: string): Observable<EngagementSummary> {
        return this.put(ApiPaths.ARTICLES.VIEW(articleId), {}, EngagementSummarySchema);
    }
}
