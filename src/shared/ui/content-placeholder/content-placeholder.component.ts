import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { IconComponent, type IconName } from '../icon';

export type ContentPlaceholderKind =
    'video' | 'image' | 'avatar' | 'logo' | 'banner' | 'illustration' | 'document';

export type ContentPlaceholderRatio = '16 / 9' | '1 / 1' | '3 / 1' | 'auto';

const ICONS: Readonly<Record<ContentPlaceholderKind, IconName>> = {
    video: 'circle-play',
    image: 'monitor',
    avatar: 'person',
    logo: 'logo',
    banner: 'monitor',
    illustration: 'file-text',
    document: 'file-text',
};

const RATIOS: Readonly<Record<ContentPlaceholderKind, ContentPlaceholderRatio>> = {
    video: '16 / 9',
    image: '16 / 9',
    avatar: '1 / 1',
    logo: '3 / 1',
    banner: '3 / 1',
    illustration: '1 / 1',
    document: 'auto',
};

/** Место для контента клиента; не загружает медиа и не имитирует рабочий плеер. */
@Component({
    selector: 'app-content-placeholder',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IconComponent, TranslocoPipe],
    template: `
        <div
            class="content-placeholder"
            [style.aspect-ratio]="aspectRatio()"
        >
            <app-icon
                [name]="icon()"
                size="xxl"
            />
            <span>{{ label() || ('contentPlaceholder.' + kind() | transloco) }}</span>
        </div>
    `,
    styleUrl: './content-placeholder.component.scss',
})
export class ContentPlaceholderComponent {
    readonly kind = input.required<ContentPlaceholderKind>();
    readonly label = input<string>();
    readonly ratio = input<ContentPlaceholderRatio>();

    protected readonly icon = computed(() => ICONS[this.kind()]);
    protected readonly aspectRatio = computed(() => this.ratio() ?? RATIOS[this.kind()]);
}
