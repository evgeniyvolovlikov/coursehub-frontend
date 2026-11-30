import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { LanguageStore, injectTranslate } from '@shared/i18n';
import { IconComponent } from '@shared/ui/icon';

import { formatCompactCount } from '../../model/engagement-format';

/** Глаз и число просмотров: уникальные вошедшие пользователи, без админов */
@Component({
    selector: 'app-views-counter',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent],
    template: `
        <span
            class="views-counter"
            [attr.title]="title()"
        >
            <app-icon
                name="eye-opened"
                size="s"
            />
            <span aria-hidden="true">{{ countLabel() }}</span>
            <span class="views-counter__sr">{{ title() }}</span>
        </span>
    `,
    styleUrl: './views-counter.component.scss',
})
export class ViewsCounterComponent {
    private readonly language = inject(LanguageStore);
    private readonly translate = injectTranslate();
    readonly count = input<number>(0);

    protected readonly countLabel = computed(() =>
        formatCompactCount(this.count(), this.language.lang()),
    );

    protected readonly title = computed(() =>
        this.translate('engagement.views', { count: this.count() }),
    );
}
