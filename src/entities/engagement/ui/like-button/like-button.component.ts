import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { LanguageStore, injectTranslate } from '@shared/i18n';
import { IconComponent } from '@shared/ui/icon';

import { formatCompactCount } from '../../model/engagement-format';

/** Кнопка «нравится»: сердечко и счётчик. Dumb — что делать по клику, решает родитель */
@Component({
    selector: 'app-like-button',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent],
    template: `
        <button
            type="button"
            class="like-button"
            [class.like-button--active]="liked()"
            [attr.aria-pressed]="liked()"
            [attr.aria-label]="ariaLabel()"
            [attr.aria-busy]="pending() || null"
            [attr.title]="disabledReason()"
            [disabled]="!!disabledReason()"
            (click)="toggled.emit()"
        >
            <app-icon
                [name]="liked() ? 'heart-fill' : 'heart'"
                size="s"
            />
            <span class="like-button__count">{{ countLabel() }}</span>
        </button>
    `,
    styleUrl: './like-button.component.scss',
})
export class LikeButtonComponent {
    private readonly language = inject(LanguageStore);
    private readonly translate = injectTranslate();
    readonly liked = input<boolean>(false);
    readonly count = input<number>(0);
    readonly pending = input<boolean>(false);
    /** Почему отметить нельзя (подсказка на кнопке); null — можно */
    readonly disabledReason = input<string | null>(null);

    readonly toggled = output<void>();

    protected readonly countLabel = computed(() =>
        formatCompactCount(this.count(), this.language.lang()),
    );

    protected readonly ariaLabel = computed(() => {
        const t = this.translate;
        return t('engagement.like.aria', {
            action: t(this.liked() ? 'engagement.like.remove' : 'engagement.like.add'),
            likes: t('engagement.likes', { count: this.count() }),
        });
    });
}
