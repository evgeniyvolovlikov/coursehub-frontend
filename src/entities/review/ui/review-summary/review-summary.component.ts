import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseReviewSummary, ReviewRating } from '@shared/api/contracts';
import { LanguageStore } from '@shared/i18n';

import { formatAverage, ratingBars } from '../../model/review-format';
import { StarRatingComponent } from '../star-rating/star-rating.component';

/**
 * Сводка отзывов: средняя крупно, звёзды, число отзывов и полоски распределения.
 * Полоска — кнопка-фильтр: показать отзывы только с этой оценкой (повторный клик — все).
 */
@Component({
    selector: 'app-review-summary',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslocoPipe, StarRatingComponent],
    template: `
        @let data = summary();
        <div class="review-summary">
            <div class="review-summary__score">
                <span class="review-summary__average">{{ average() }}</span>
                <span class="review-summary__out-of">{{
                    'reviews.summary.outOf' | transloco
                }}</span>
                <app-star-rating
                    [value]="data.average ?? 0"
                    size="l"
                />
                <span class="review-summary__count">
                    {{ 'reviews.summary.count' | transloco: { count: data.count } }}
                </span>
            </div>

            <ul
                class="review-summary__bars"
                [attr.aria-label]="'reviews.summary.filterGroup' | transloco"
            >
                @for (bar of bars(); track bar.rating) {
                    <li>
                        <button
                            type="button"
                            class="review-summary__bar"
                            [class.review-summary__bar--active]="filter() === bar.rating"
                            [attr.aria-pressed]="filter() === bar.rating"
                            [attr.aria-label]="
                                'reviews.summary.filterLabel' | transloco: { rating: bar.rating }
                            "
                            [disabled]="bar.count === 0"
                            (click)="toggle(bar.rating)"
                        >
                            <span class="review-summary__bar-label">{{ bar.rating }} ★</span>
                            <span
                                class="review-summary__track"
                                aria-hidden="true"
                            >
                                <span
                                    class="review-summary__fill"
                                    [style.width.%]="bar.percent"
                                ></span>
                            </span>
                            <span class="review-summary__bar-count">{{ bar.count }}</span>
                        </button>
                    </li>
                }
            </ul>
        </div>
    `,
    styleUrl: './review-summary.component.scss',
})
export class ReviewSummaryComponent {
    private readonly lang = inject(LanguageStore).lang;

    readonly summary = input.required<CourseReviewSummary>();
    readonly filter = input<ReviewRating | null>(null);

    readonly filterChange = output<ReviewRating | null>();

    protected readonly average = computed(() => formatAverage(this.summary().average, this.lang()));
    protected readonly bars = computed(() => ratingBars(this.summary()));

    protected toggle(rating: ReviewRating): void {
        this.filterChange.emit(this.filter() === rating ? null : rating);
    }
}
