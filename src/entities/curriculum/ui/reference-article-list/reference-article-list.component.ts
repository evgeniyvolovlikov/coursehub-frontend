import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CatalogArticle } from '@shared/api/contracts';
import { ArticleCodeBadgeComponent } from '@shared/ui/article-code-badge';

import { ReferenceGroup } from '../../model/reference-filter';

/**
 * Статьи справочника после фильтра. Dumb: что открыть по клику, решает виджет.
 * Группы с модулем — область «Весь курс»; без модуля — плоский список.
 */
@Component({
    selector: 'app-reference-article-list',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ArticleCodeBadgeComponent, TranslocoPipe],
    templateUrl: './reference-article-list.component.html',
    styleUrl: './reference-article-list.component.scss',
})
export class ReferenceArticleListComponent {
    readonly groups = input.required<ReferenceGroup[]>();
    /** Урок страницы курса: его номер подсвечивается, перейти в него нельзя */
    readonly currentLessonNumber = input<number | null>(null);
    readonly selectedArticleId = input<string | null>(null);

    readonly articleSelect = output<string>();
    /** Сквозной номер урока: «Смотреть в уроке N» */
    readonly lessonSelect = output<number>();

    protected isPlanned(article: CatalogArticle): boolean {
        return article.status !== 'PUBLISHED';
    }
}
