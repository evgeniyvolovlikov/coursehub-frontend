import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { ComplexityBlockData } from '@shared/api/contracts';

@Component({
    selector: 'app-article-block-complexity',
    imports: [TranslocoPipe],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './article-block-complexity.component.html',
    styleUrl: './article-block-complexity.component.scss',
})
export class ArticleBlockComplexityComponent {
    readonly data = input.required<ComplexityBlockData>();
}
