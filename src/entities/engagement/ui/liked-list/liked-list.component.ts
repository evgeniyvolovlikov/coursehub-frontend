import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { ArticleKind, LikedArticle, LikedLesson, MyLikes } from '@shared/api/contracts';
import { COURSE_PAGE_QUERY, RouteBuilder } from '@shared/config/routes.config';
import { injectTranslate } from '@shared/i18n';
import { ArticleCodeBadgeComponent } from '@shared/ui/article-code-badge';
import { CardComponent } from '@shared/ui/card';
import { IconComponent } from '@shared/ui/icon';
import { TabItem, TabsComponent } from '@shared/ui/tabs';

type LikedTab = 'lessons' | 'articles';

const SECONDS_PER_MINUTE = 60;

interface LessonRow {
    readonly item: LikedLesson;
    readonly link: string;
    readonly query: Record<string, string>;
    readonly minutes: number;
}

interface ArticleRow {
    readonly item: LikedArticle;
    /** Код и тип для бейджа; null — статья без кода */
    readonly badge: { readonly code: string; readonly kind: ArticleKind } | null;
    readonly link: string;
}

/**
 * «Понравилось» в личном кабинете: вкладки «Видеоуроки» и «Статьи».
 * Dumb: данные, загрузка и ошибка приходят снаружи. Урок открывается на странице
 * своего курса, статья — на собственной странице.
 */
@Component({
    selector: 'app-liked-list',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterLink,
        TranslocoPipe,
        CardComponent,
        IconComponent,
        TabsComponent,
        ArticleCodeBadgeComponent,
    ],
    templateUrl: './liked-list.component.html',
    styleUrl: './liked-list.component.scss',
})
export class LikedListComponent {
    private readonly translate = injectTranslate();

    /** null — ещё не загружены */
    readonly likes = input<MyLikes | null>(null);
    readonly loading = input(false);
    readonly error = input<string | null>(null);

    protected readonly activeTab = signal<LikedTab>('lessons');

    /** Не «tabs»: так называется template-ссылка #tabs на app-tabs в шаблоне */
    protected readonly tabItems = computed((): TabItem<LikedTab>[] => {
        const likes = this.likes();
        return [
            {
                id: 'lessons',
                label: this.translate('likes.tabs.lessons', { count: likes?.lessons.total ?? 0 }),
            },
            {
                id: 'articles',
                label: this.translate('likes.tabs.articles', { count: likes?.articles.total ?? 0 }),
            },
        ];
    });

    protected readonly lessonRows = computed((): LessonRow[] =>
        (this.likes()?.lessons.items ?? []).map((item) => ({
            item,
            link: RouteBuilder.COURSE_DETAILS(item.courseSlug),
            query: { [COURSE_PAGE_QUERY.LESSON]: item.id },
            minutes: Math.max(1, Math.round(item.durationSeconds / SECONDS_PER_MINUTE)),
        })),
    );

    protected readonly articleRows = computed((): ArticleRow[] =>
        (this.likes()?.articles.items ?? []).map((item) => ({
            item,
            badge: item.code && item.kind ? { code: item.code, kind: item.kind } : null,
            link: RouteBuilder.ARTICLE_DETAILS(item.id),
        })),
    );

    /** Сервер отдаёт последние 50: подсказка «показаны N из M», если лайков больше */
    protected readonly truncated = computed(() => {
        const likes = this.likes();
        if (!likes) return null;
        const list = this.activeTab() === 'lessons' ? likes.lessons : likes.articles;
        return list.total > list.items.length
            ? { shown: list.items.length, total: list.total }
            : null;
    });
}
