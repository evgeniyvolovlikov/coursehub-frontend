import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    computed,
    forwardRef,
    inject,
    signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { REVIEW_RATINGS, ReviewRating } from '@shared/api/contracts';

import { STAR_PATH } from '../star-rating/star-rating.component';

/**
 * Ввод оценки 1–5 для реактивной формы. Доступность — как у группы радиокнопок:
 * Tab попадает на выбранную звезду, стрелки меняют оценку, Space/Enter — выбор.
 * Наведение подсвечивает звёзды до курсора, но значение меняет только клик.
 */
@Component({
    selector: 'app-star-input',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslocoPipe],
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => StarInputComponent),
            multi: true,
        },
    ],
    template: `
        <div
            class="star-input"
            role="radiogroup"
            [attr.aria-label]="'reviews.rating.input' | transloco"
            (mouseleave)="hovered.set(null)"
        >
            @for (rating of ratings; track rating) {
                <button
                    type="button"
                    role="radio"
                    class="star-input__star"
                    [class.star-input__star--on]="rating <= shown()"
                    [attr.aria-checked]="value() === rating"
                    [attr.aria-label]="'reviews.rating.option' | transloco: { rating: rating }"
                    [attr.tabindex]="rating === focusTarget() ? 0 : -1"
                    [disabled]="disabled()"
                    (click)="select(rating)"
                    (mouseenter)="hovered.set(rating)"
                    (keydown)="onKeydown($event, rating)"
                    (blur)="onTouched()"
                >
                    <svg
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                    >
                        <path [attr.d]="starPath" />
                    </svg>
                </button>
            }
        </div>
    `,
    styleUrl: './star-input.component.scss',
})
export class StarInputComponent implements ControlValueAccessor {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

    protected readonly ratings = REVIEW_RATINGS;
    protected readonly starPath = STAR_PATH;

    protected readonly value = signal<ReviewRating | null>(null);
    protected readonly hovered = signal<ReviewRating | null>(null);
    protected readonly disabled = signal(false);

    protected readonly shown = computed(() => this.hovered() ?? this.value() ?? 0);
    /** Куда ведёт Tab: выбранная звезда, а без оценки — первая */
    protected readonly focusTarget = computed(() => this.value() ?? 1);

    private onChange: (value: ReviewRating | null) => void = () => undefined;
    protected onTouched: () => void = () => undefined;

    writeValue(value: ReviewRating | null): void {
        this.value.set(value ?? null);
    }

    registerOnChange(fn: (value: ReviewRating | null) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(disabled: boolean): void {
        this.disabled.set(disabled);
    }

    protected select(rating: ReviewRating): void {
        this.value.set(rating);
        this.onChange(rating);
    }

    protected onKeydown(event: KeyboardEvent, current: ReviewRating): void {
        const step =
            event.key === 'ArrowRight' || event.key === 'ArrowUp'
                ? 1
                : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
                  ? -1
                  : 0;
        if (step === 0) return;
        event.preventDefault();
        const next = Math.min(5, Math.max(1, current + step)) as ReviewRating;
        this.select(next);
        const stars =
            this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.star-input__star');
        stars[next - 1]?.focus();
    }
}
