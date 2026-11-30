import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { LessonContentBlockData } from '@shared/api/contracts';
import { RichTextComponent } from '@shared/ui/rich-text';

/**
 * БЫЛО: копия ArticleBlockTextComponent + `console.warn('blockData:', ...)` в computed —
 * контент урока (включая платный) печатался в консоль на каждом пересчёте.
 */
@Component({
    selector: 'app-lesson-block-text',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RichTextComponent],
    template: `<app-rich-text
        [content]="data().content"
        [format]="data().format"
    />`,
})
export class LessonBlockTextComponent {
    readonly data = input.required<LessonContentBlockData>();
}
