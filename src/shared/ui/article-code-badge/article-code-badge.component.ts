import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { ARTICLE_KIND_LABEL_KEY, ArticleKind } from '../../api/contracts';
import { injectTranslate } from '../../i18n';

/**
 * Код статьи боковой панели («Гл-08») с цветом по типу: Гл / Шп / Ал / Зд.
 * Чисто визуальный: что делать по клику, решает потребитель (кнопка вокруг бейджа).
 * planned — статья запланирована (черновик): код виден, но приглушён.
 */
@Component({
    selector: 'app-article-code-badge',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '{{ code() }}',
    styleUrl: './article-code-badge.component.scss',
    host: {
        '[class]': 'hostClasses()',
        '[attr.title]': 'hint()',
    },
})
export class ArticleCodeBadgeComponent {
    private readonly translate = injectTranslate();

    readonly code = input.required<string>();
    readonly kind = input.required<ArticleKind>();
    readonly planned = input<boolean>(false);
    /** Подсказка при наведении; по умолчанию — тип статьи */
    readonly hintText = input<string | null>(null);

    protected readonly hostClasses = computed(
        () =>
            `code-badge code-badge--${this.kind().toLowerCase().replace('_', '-')}` +
            (this.planned() ? ' code-badge--planned' : ''),
    );

    protected readonly hint = computed(() => {
        const base = this.hintText() ?? this.translate(ARTICLE_KIND_LABEL_KEY[this.kind()]);
        return this.planned() ? this.translate('curriculum.kind.planned', { label: base }) : base;
    });
}
