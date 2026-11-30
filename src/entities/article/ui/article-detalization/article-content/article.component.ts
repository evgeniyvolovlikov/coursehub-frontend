import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { Article, withBlockKeys } from '@shared/api/contracts';
import { CoverImageComponent } from '@shared/ui/cover-image';

import { ArticleBlockRendererComponent } from '../article-blocks/article-block-renderer.component';
import { ArticleHeaderComponent } from '../article-header/article-header.component';

@Component({
    selector: 'app-article-content',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './article.component.html',
    styleUrl: './article.component.scss',
    imports: [
        CoverImageComponent,
        ArticleBlockRendererComponent,
        ArticleHeaderComponent,
        TranslocoPipe,
    ],
})
export class ArticleComponent {
    readonly article = input.required<Article>();

    /** Ключи блоков для track: стабильны по типу+индексу (бекенд id не даёт) */
    readonly blocks = computed(() => withBlockKeys(this.article().blocks));
}
