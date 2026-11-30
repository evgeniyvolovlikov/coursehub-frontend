import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    CourseReview,
    CourseReviewSummary,
    CourseReviewSummarySchema,
    MyReviewState,
    MyReviewStateSchema,
    ReviewPage,
    ReviewPageSchema,
    ReviewRating,
    ReviewSchema,
    SaveReviewDto,
} from '@shared/api/contracts';

/** reviews.controller.ts: читать — всем; свой отзыв — вошедшим; скрыть/вернуть — админу */
@Injectable({ providedIn: 'root' })
export class ReviewApiService extends BaseApiService {
    summary(slug: string): Observable<CourseReviewSummary> {
        return this.get(ApiPaths.COURSES.REVIEWS_SUMMARY(slug), CourseReviewSummarySchema);
    }

    list(slug: string, cursor: string | null, rating: ReviewRating | null): Observable<ReviewPage> {
        return this.get(ApiPaths.COURSES.REVIEWS(slug), ReviewPageSchema, { cursor, rating });
    }

    saveMine(slug: string, dto: SaveReviewDto): Observable<MyReviewState> {
        return this.put(ApiPaths.COURSES.MY_REVIEW(slug), dto, MyReviewStateSchema);
    }

    deleteMine(slug: string): Observable<MyReviewState> {
        return this.deleteWithResponse(ApiPaths.COURSES.MY_REVIEW(slug), MyReviewStateSchema);
    }

    hide(id: string): Observable<CourseReview> {
        return this.post(ApiPaths.REVIEWS.HIDE(id), {}, ReviewSchema);
    }

    restore(id: string): Observable<CourseReview> {
        return this.post(ApiPaths.REVIEWS.RESTORE(id), {}, ReviewSchema);
    }
}
