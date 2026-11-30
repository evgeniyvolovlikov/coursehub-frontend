import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { HtmlSanitizer, RichTextFormat } from '../../lib/html/html-sanitizer';

/**
 * Заменяет три компонента: markdown-renderer, ArticleBlockText и LessonBlockText.
 * Dumb-компонент: получает формат и контент, ничего не знает о статьях и уроках.
 * Стили .markdown-body переносятся из markdown-renderer.component.scss без изменений.
 */
@Component({
    selector: 'app-rich-text',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<div
        class="markdown-body"
        [innerHTML]="html()"
    ></div>`,
    styleUrl: './rich-text.component.scss',
})
export class RichTextComponent {
    private readonly sanitizer = inject(HtmlSanitizer);

    readonly content = input.required<string>();
    readonly format = input<RichTextFormat>('MARKDOWN');

    protected readonly html = computed(() =>
        this.sanitizer.richText(this.content(), this.format()),
    );
}
