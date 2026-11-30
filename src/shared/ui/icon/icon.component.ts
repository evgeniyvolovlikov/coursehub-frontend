import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { IconService } from './icon.service';
import { IconName } from './icon.types';

export type IconSize = 's' | 'm' | 'l' | 'xl' | 'xxl' | 'xxxl';

@Component({
    selector: 'app-icon',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    styleUrl: './icon.component.scss',
    template: `
        @if (svgContent(); as content) {
            <span
                [class]="wrapperClass()"
                [innerHTML]="content"
                [attr.aria-label]="description() || null"
                [attr.aria-hidden]="description() ? null : true"
                [attr.role]="description() ? 'img' : null"
            ></span>
        }
    `,
})
export class IconComponent {
    private readonly iconService = inject(IconService);

    readonly name = input.required<IconName>();

    readonly wrapperClass = computed(() => `icon-wrapper icon--size-${this.size()}`);

    /** Задано — иконка значимая (role="img"); не задано — декоративная (aria-hidden) */
    readonly description = input<string>();

    readonly size = input<IconSize>('m');

    /**
     * Синхронно, без toObservable: при гидратации разметка из TransferState доступна
     * в первом же кадре, и серверная иконка не пересоздаётся
     */
    readonly svgContent = computed(() => this.iconService.icon(this.name())());

    readonly sizeClass = computed(() => `icon--size-${this.size()}`);
}
