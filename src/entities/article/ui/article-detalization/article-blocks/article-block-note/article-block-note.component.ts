import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { NoteBlockData } from '@shared/api/contracts';
import { IconComponent } from '@shared/ui/icon';

@Component({
    selector: 'app-article-block-note',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './article-block-note.component.html',
    styleUrl: './article-block-note.component.scss',
    imports: [IconComponent],
})
export class ArticleBlockNoteComponent {
    readonly data = input.required<NoteBlockData>();
}
