import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    output,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseReview } from '@shared/api/contracts';
import { LanguageStore, injectTranslate } from '@shared/i18n';

import { formatReviewDate } from '../../model/review-format';
import { StarRatingComponent } from '../star-rating/star-rating.component';

/**
 * Карточка отзыва: звёзды, автор, дата и текст. Dumb: «Отклонить»/«Опубликовать» уходят наружу,
 * кнопки — по permissions с сервера. Текст — простой, выводится интерполяцией (без HTML).
 */
@Component({
    selector: 'app-review-item',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslocoPipe, StarRatingComponent],
    template: `
        @let item = review();
        <article
            class="review-item"
            [class.review-item--hidden]="item.status === 'HIDDEN'"
            [class.review-item--pending]="item.status === 'PENDING'"
            [attr.aria-busy]="busy() || null"
        >
            <header class="review-item__header">
                <app-star-rating
                    [value]="item.rating"
                    size="s"
                />
                <span class="review-item__author">
                    @if (photoUrl(); as url) {
                        <img
                            class="review-item__photo"
                            [src]="url"
                            alt=""
                            loading="lazy"
                            (error)="photoFailed.set(true)"
                        />
                    } @else if (item.author?.avatarUrl) {
                        <span
                            class="review-item__photo review-item__photo--initial"
                            aria-hidden="true"
                            >{{ initial() }}</span
                        >
                    }
                    <span class="review-item__name">{{ authorName() }}</span>
                </span>
                <time
                    class="review-item__meta"
                    [attr.datetime]="item.createdAt"
                    >{{ date() }}</time
                >
                @if (item.editedAt) {
                    <span class="review-item__meta">{{ 'reviews.item.edited' | transloco }}</span>
                }
                @if (item.status === 'PENDING') {
                    <span class="review-item__badge review-item__badge--pending">{{
                        'reviews.item.pending' | transloco
                    }}</span>
                } @else if (item.status === 'HIDDEN') {
                    <span class="review-item__badge">{{ 'reviews.item.hidden' | transloco }}</span>
                }
            </header>

            @if (item.body; as body) {
                <p class="review-item__body">{{ body }}</p>
            }

            @if (item.permissions.canHide || item.permissions.canRestore) {
                <div class="review-item__actions">
                    @if (item.permissions.canRestore) {
                        <button
                            type="button"
                            class="review-item__action"
                            [disabled]="busy()"
                            (click)="restoreRequested.emit()"
                        >
                            {{ 'reviews.item.restore' | transloco }}
                        </button>
                    }
                    @if (item.permissions.canHide) {
                        <button
                            type="button"
                            class="review-item__action review-item__action--danger"
                            [disabled]="busy()"
                            (click)="hideRequested.emit()"
                        >
                            {{
                                (item.status === 'PUBLISHED'
                                    ? 'reviews.item.unpublish'
                                    : 'reviews.item.hide'
                                ) | transloco
                            }}
                        </button>
                    }
                </div>
            }
        </article>
    `,
    styleUrl: './review-item.component.scss',
})
export class ReviewItemComponent {
    private readonly lang = inject(LanguageStore).lang;
    private readonly translate = injectTranslate();

    readonly review = input.required<CourseReview>();
    readonly busy = input<boolean>(false);

    readonly hideRequested = output<void>();
    readonly restoreRequested = output<void>();

    protected readonly authorName = computed(
        () => this.review().author?.username ?? this.translate('reviews.item.deletedAuthor'),
    );

    /** Ссылка на фото устарела — первая буква логина; новый отзыв — новая попытка */
    protected readonly photoFailed = linkedSignal({
        source: () => this.review().author?.avatarUrl,
        computation: () => false,
    });

    protected readonly photoUrl = computed(() =>
        this.photoFailed() ? null : (this.review().author?.avatarUrl ?? null),
    );

    protected readonly initial = computed(() =>
        (Array.from(this.authorName())[0] ?? '?').toUpperCase(),
    );

    protected readonly date = computed(() =>
        formatReviewDate(this.review().createdAt, this.lang()),
    );
}
