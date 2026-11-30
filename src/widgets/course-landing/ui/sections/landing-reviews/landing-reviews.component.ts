import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { ReviewItemComponent, ReviewStore, ReviewSummaryComponent } from '@entities/review';

import { ButtonComponent } from '@shared/ui/button';

import { LANDING_ANCHORS } from '../../../model/landing.content';
import { SectionHeadingComponent } from '../../section-heading/section-heading.component';

/**
 * Отзывы на лендинге — только чтение: лендинг видят гости (guestGuard), а оставить
 * отзыв можно на странице курса после 10 уроков. Средняя и распределение по звёздам
 * (полоска — фильтр) и лента карточек. Пока отзывов нет — секции нет.
 * ReviewStore загружает и провайдит лендинг (course-landing): сводку читает и главный экран.
 *
 * Тексты интерфейса — из Transloco (reviews.*), сами отзывы не переводятся.
 */
@Component({
    selector: 'app-landing-reviews',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        TranslocoPipe,
        SectionHeadingComponent,
        ReviewSummaryComponent,
        ReviewItemComponent,
        ButtonComponent,
    ],
    template: `
        @if (store.summary(); as summary) {
            @if (summary.count > 0) {
                <section
                    class="reviews"
                    [id]="anchors.reviews"
                    aria-labelledby="reviews-title"
                >
                    <div class="reviews__container">
                        <app-section-heading
                            headingId="reviews-title"
                            [heading]="'reviews.section.heading' | transloco"
                            [lead]="'reviews.section.lead' | transloco"
                        />

                        <div class="reviews__layout">
                            <app-review-summary
                                class="reviews__summary"
                                [summary]="summary"
                                [filter]="store.ratingFilter()"
                                (filterChange)="store.setRatingFilter($event)"
                            />

                            <div class="reviews__feed">
                                @if (store.items().length === 0 && store.ratingFilter()) {
                                    <p class="reviews__state">
                                        {{ 'reviews.list.empty' | transloco }}
                                    </p>
                                }
                                <ul class="reviews__list">
                                    @for (review of store.items(); track review.id) {
                                        <li><app-review-item [review]="review" /></li>
                                    }
                                </ul>
                                @if (store.hasMore()) {
                                    <button
                                        app-button
                                        type="button"
                                        variant="outline"
                                        size="s"
                                        class="reviews__more"
                                        [loading]="store.isLoadingMore()"
                                        (click)="store.loadMore()"
                                    >
                                        {{ 'reviews.list.more' | transloco }}
                                    </button>
                                }
                            </div>
                        </div>
                    </div>
                </section>
            }
        }
    `,
    styleUrl: './landing-reviews.component.scss',
})
export class LandingReviewsComponent {
    protected readonly store = inject(ReviewStore);
    protected readonly anchors = LANDING_ANCHORS;
}
