import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { ArticleCodeRef, CourseArticleCoverage } from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
import { ArticleCodeBadgeComponent } from '@shared/ui/article-code-badge';

import { formatLessonNumbers } from '../../model/lesson-numbers';

/**
 * Обзорная таблица силлабуса: статьи по модулям. Все числа — из ответа сервера,
 * клиент ничего не досчитывает: «Итого статей» — уникальные статьи курса (78),
 * а не сумма колонки (84), и это объясняется подписью под таблицей.
 */
@Component({
    selector: 'app-course-coverage-table',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ArticleCodeBadgeComponent, TranslocoPipe],
    templateUrl: './course-coverage-table.component.html',
    styleUrl: './course-coverage-table.component.scss',
})
export class CourseCoverageTableComponent {
    private readonly translate = injectTranslate();
    readonly coverage = input.required<CourseArticleCoverage>();
    /** Админ видит нарушения плана: статьи без уроков и уроки вне модулей */
    readonly isAdmin = input<boolean>(false);

    /** Открыть статью: только опубликованные (или любые для админа) — у них есть id */
    readonly articleSelect = output<string>();

    protected readonly hasCrossModuleArticles = computed(() => {
        const { totals } = this.coverage();
        return totals.articlesAcrossModules > totals.articles;
    });

    protected readonly problems = computed(() => {
        const { articlesWithoutLessons, lessonsOutsideModules } = this.coverage();
        const result: string[] = [];
        if (articlesWithoutLessons.length > 0) {
            result.push(
                this.translate('coverage.problems.articlesWithoutLessons', {
                    codes: articlesWithoutLessons.map((a) => a.code).join(', '),
                }),
            );
        }
        if (lessonsOutsideModules.length > 0) {
            result.push(
                this.translate('coverage.problems.lessonsOutsideModules', {
                    lessons: formatLessonNumbers(lessonsOutsideModules),
                }),
            );
        }
        return result;
    });

    protected canOpen(ref: ArticleCodeRef): boolean {
        return ref.id !== null;
    }

    protected open(ref: ArticleCodeRef): void {
        if (ref.id) this.articleSelect.emit(ref.id);
    }
}
