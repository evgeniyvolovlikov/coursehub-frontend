import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LessonPanelArticles, PanelArticle } from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
import { ArticleCodeBadgeComponent } from '@shared/ui/article-code-badge';

/**
 * Статьи боковой панели урока. Dumb: что открыть по клику, решает виджет.
 * Правило «Плана статей»: у урока есть статьи — показываем их (scope = lesson),
 * нет — статьи его модуля (scope = module). Решение принимает сервер, компонент только
 * объясняет его пользователю.
 */
@Component({
    selector: 'app-lesson-panel-list',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ArticleCodeBadgeComponent, TranslocoPipe],
    templateUrl: './lesson-panel-list.component.html',
    styleUrl: './lesson-panel-list.component.scss',
})
export class LessonPanelListComponent {
    private readonly translate = injectTranslate();
    readonly panel = input.required<LessonPanelArticles>();
    readonly selectedArticleId = input<string | null>(null);

    readonly articleSelect = output<string>();
    /** Сквозной номер урока: «Смотреть в уроке N» */
    readonly lessonSelect = output<number>();

    protected readonly heading = computed(() => {
        const { scope, lessonNumber, module } = this.panel();
        const t = this.translate;
        if (scope === 'lesson') return t('reference.lessonHeading', { number: lessonNumber });
        return module
            ? t('reference.moduleHeading', { number: module.number, title: module.title })
            : t('reference.moduleHeadingPlain');
    });

    protected readonly hint = computed(() => {
        const { scope, lessonNumber, items } = this.panel();
        if (scope === 'lesson') return null;
        return items.length > 0
            ? this.translate('reference.moduleFallbackHint', { number: lessonNumber })
            : null;
    });

    protected isPlanned(article: PanelArticle): boolean {
        return article.status !== 'PUBLISHED';
    }

    /** Другие уроки статьи: в текущем пользователь уже находится */
    protected otherLessons(article: PanelArticle): number[] {
        const current = this.panel().lessonNumber;
        return article.lessons.filter((n) => n !== current);
    }
}
