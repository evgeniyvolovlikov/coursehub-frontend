import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { REVIEW_RATINGS } from '@shared/api/contracts';

import { starFill } from '../../model/review-format';

/** Путь звезды в квадрате 20×20 — общий для показа и ввода оценки */
export const STAR_PATH =
    'M10 1.6l2.47 5.3 5.78.7-4.27 3.96 1.12 5.72L10 14.4l-5.1 2.88 1.12-5.72L1.75 7.6l5.78-.7z';

/**
 * Звёзды для показа оценки, в том числе дробной (4,7 — пятая заполнена на 70%).
 * Для скринридера — одна подпись «Оценка 4,7 из 5», сами звёзды скрыты.
 */
@Component({
    selector: 'app-star-rating',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslocoPipe],
    template: `
        <span
            class="star-rating"
            [class.star-rating--l]="size() === 'l'"
            [class.star-rating--s]="size() === 's'"
            role="img"
            [attr.aria-label]="'reviews.rating.value' | transloco: { rating: label() }"
        >
            @for (fill of fills(); track $index) {
                <svg
                    class="star-rating__star"
                    viewBox="0 0 20 20"
                    aria-hidden="true"
                >
                    <defs>
                        <clipPath [attr.id]="clipId + $index">
                            <rect
                                x="0"
                                y="0"
                                height="20"
                                [attr.width]="fill * 20"
                            />
                        </clipPath>
                    </defs>
                    <path
                        class="star-rating__empty"
                        [attr.d]="starPath"
                    />
                    <path
                        class="star-rating__full"
                        [attr.d]="starPath"
                        [attr.clip-path]="'url(#' + clipId + $index + ')'"
                    />
                </svg>
            }
        </span>
    `,
    styleUrl: './star-rating.component.scss',
})
export class StarRatingComponent {
    readonly value = input.required<number>();
    readonly size = input<'s' | 'm' | 'l'>('m');

    protected readonly starPath = STAR_PATH;
    /** id clipPath уникален на странице: звёзд много, а id в SVG — глобальные */
    protected readonly clipId = `star-clip-${Math.random().toString(36).slice(2, 9)}-`;

    protected readonly fills = computed(() =>
        REVIEW_RATINGS.map((_, index) => starFill(this.value(), index)),
    );
    protected readonly label = computed(() => String(Math.round(this.value() * 10) / 10));
}
