import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import {
    ARTICLE_KIND_LABEL_KEY,
    Article,
    ArticleKind,
    ArticleLevel,
    ArticleTag,
} from '@shared/api/contracts';
import { ArticleCodeBadgeComponent } from '@shared/ui/article-code-badge';
import { BadgeComponent } from '@shared/ui/badge';

@Component({
    selector: 'app-article-header',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './article-header.component.html',
    styleUrl: './article-header.component.scss',
    imports: [BadgeComponent, ArticleCodeBadgeComponent, TranslocoPipe],
})
export class ArticleHeaderComponent {
    readonly article = input.required<Article>();

    /** Код статьи боковой панели («Гл-08 · Глоссарий»); null — статья без кода */
    protected readonly codeInfo = computed(
        (): { code: string; kind: ArticleKind; labelKey: string } | null => {
            const { code, kind } = this.article();
            return code && kind
                ? { code, kind, labelKey: ARTICLE_KIND_LABEL_KEY[kind as ArticleKind] }
                : null;
        },
    );

    get tags(): ArticleTag[] {
        return this.article().tags;
    }
    get levelData(): ArticleLevel {
        return this.article().level;
    }
}
