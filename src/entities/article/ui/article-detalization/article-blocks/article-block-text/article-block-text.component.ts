import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { TextBlockData } from '@shared/api/contracts';
import { RichTextComponent } from '@shared/ui/rich-text';

/**
 * БЫЛО: собственный DOMPurify с политикой по умолчанию + innerHTML (повторная
 * санитизация Angular молча резала разметку). СТАЛО: делегирует единой политике.
 * Файл .html удаляется — шаблон inline (одна строка).
 */
@Component({
    selector: 'app-article-block-text',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RichTextComponent],
    template: `<app-rich-text
        [content]="data().content"
        [format]="data().format"
    />`,
})
export class ArticleBlockTextComponent {
    readonly data = input.required<TextBlockData>();
}
