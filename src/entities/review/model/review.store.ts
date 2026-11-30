import { Injectable, computed, inject, signal } from '@angular/core';

import { Observable, finalize, tap } from 'rxjs';

import { getErrorMessage } from '@shared/api/api-error';
import {
    CourseReview,
    CourseReviewSummary,
    MyReviewState,
    ReviewRating,
    SaveReviewDto,
} from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { ReviewApiService } from '../api/review-api.service';

/**
 * Отзывы одного курса: сводка, лента (с фильтром по оценке) и «мой отзыв».
 * Не root: провайдится на блоке отзывов.
 *
 * После сохранения или удаления своего отзыва сводка и первая страница ленты
 * загружаются заново: средняя и распределение — только с сервера.
 */
@Injectable()
export class ReviewStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(ReviewApiService);

    private readonly slugState = signal<string | null>(null);
    private readonly summaryState = signal<CourseReviewSummary | null>(null);
    private readonly itemsState = signal<CourseReview[]>([]);
    private readonly nextCursorState = signal<string | null>(null);
    private readonly ratingFilterState = signal<ReviewRating | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly savingState = signal(false);
    private readonly busyState = signal<ReadonlySet<string>>(new Set());

    private readonly summaryRequest = createLatestRequest();
    private readonly listRequest = createLatestRequest();
    private readonly moreRequest = createLatestRequest();

    readonly summary = this.summaryState.asReadonly();
    readonly me = computed(() => this.summaryState()?.me ?? null);
    readonly items = this.itemsState.asReadonly();
    readonly ratingFilter = this.ratingFilterState.asReadonly();
    readonly hasMore = computed(() => this.nextCursorState() !== null);
    readonly isLoading = computed(
        () => this.summaryRequest.loading() || this.listRequest.loading(),
    );
    readonly isLoadingMore = this.moreRequest.loading;
    readonly isSaving = this.savingState.asReadonly();
    readonly error = this.errorState.asReadonly();

    isBusy(id: string): boolean {
        return this.busyState().has(id);
    }

    /** Сводка и первая страница; смена курса сбрасывает фильтр */
    load(slug: string): void {
        if (this.slugState() !== slug) {
            this.ratingFilterState.set(null);
            this.summaryState.set(null);
            this.itemsState.set([]);
        }
        this.slugState.set(slug);
        this.reload();
    }

    setRatingFilter(rating: ReviewRating | null): void {
        if (this.ratingFilterState() === rating) return;
        this.ratingFilterState.set(rating);
        this.loadFirstPage();
    }

    loadMore(): void {
        const slug = this.slugState();
        const cursor = this.nextCursorState();
        if (!slug || !cursor || this.moreRequest.loading()) return;
        this.moreRequest.run(this.api.list(slug, cursor, this.ratingFilterState()), {
            next: (page) => {
                const known = new Set(this.itemsState().map((item) => item.id));
                this.itemsState.update((items) => [
                    ...items,
                    ...page.items.filter((item) => !known.has(item.id)),
                ]);
                this.nextCursorState.set(page.nextCursor);
            },
            error: (err: unknown) =>
                this.errorState.set(getErrorMessage(err, this.translate('reviews.list.loadError'))),
        });
    }

    /** Создать или изменить свой отзыв; по успеху — свежие сводка и лента */
    save(dto: SaveReviewDto): Observable<MyReviewState> | null {
        const slug = this.slugState();
        if (!slug || this.savingState()) return null;
        this.savingState.set(true);
        return this.api.saveMine(slug, dto).pipe(
            tap(() => this.reload()),
            finalize(() => this.savingState.set(false)),
        );
    }

    deleteMine(): Observable<MyReviewState> | null {
        const slug = this.slugState();
        if (!slug || this.savingState()) return null;
        this.savingState.set(true);
        return this.api.deleteMine(slug).pipe(
            tap(() => this.reload()),
            finalize(() => this.savingState.set(false)),
        );
    }

    /** Админ: скрыть (true) или вернуть отзыв; сводка пересчитывается на сервере */
    moderate(id: string, hidden: boolean): Observable<CourseReview> {
        this.toggleBusy(id, true);
        return (hidden ? this.api.hide(id) : this.api.restore(id)).pipe(
            tap((review) => {
                this.itemsState.update((items) =>
                    items.map((item) => (item.id === review.id ? review : item)),
                );
                this.loadSummary();
            }),
            finalize(() => this.toggleBusy(id, false)),
        );
    }

    private reload(): void {
        this.loadSummary();
        this.loadFirstPage();
    }

    private loadSummary(): void {
        const slug = this.slugState();
        if (!slug) return;
        this.summaryRequest.run(this.api.summary(slug), {
            next: (summary) => this.summaryState.set(summary),
            error: (err: unknown) =>
                this.errorState.set(getErrorMessage(err, this.translate('reviews.list.loadError'))),
        });
    }

    private loadFirstPage(): void {
        const slug = this.slugState();
        if (!slug) return;
        this.errorState.set(null);
        this.moreRequest.cancel();
        this.listRequest.run(this.api.list(slug, null, this.ratingFilterState()), {
            next: (page) => {
                this.itemsState.set(page.items);
                this.nextCursorState.set(page.nextCursor);
            },
            error: (err: unknown) =>
                this.errorState.set(getErrorMessage(err, this.translate('reviews.list.loadError'))),
        });
    }

    private toggleBusy(id: string, busy: boolean): void {
        this.busyState.update((set) => {
            const next = new Set(set);
            if (busy) next.add(id);
            else next.delete(id);
            return next;
        });
    }
}
