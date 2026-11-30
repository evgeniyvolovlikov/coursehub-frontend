import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    output,
    untracked,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { ArticleLessonRef } from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';

import { ArticleDetailStore } from '../../model/article-detail.store';
import { ArticleComponent } from '../article-detalization/article-content/article.component';

/**
 * Просмотр статьи по UUID. Собственный ArticleDetailStore — изоляция от редактора.
 * Шаблон article-view.component.html без изменений (article/isLoading/error/retry).
 */
@Component({
    selector: 'app-article-view',
    standalone: true,
    imports: [ArticleComponent, ButtonComponent, TranslocoPipe],
    templateUrl: './article-view.component.html',
    styleUrl: './article-view.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [ArticleDetailStore],
})
export class ArticleViewComponent {
    private readonly translate = injectTranslate();
    private readonly store = inject(ArticleDetailStore);

    /** UUID статьи (слаг не подойдёт — ParseUUIDPipe) */
    readonly articleId = input.required<string>();

    /** «Смотреть в уроке N»: куда перейти, решает потребитель (страница курса) */
    readonly lessonSelect = output<ArticleLessonRef>();

    protected readonly article = this.store.article;
    protected readonly isLoading = this.store.isLoading;
    protected readonly error = this.store.error;

    /** Модули статьи вычисляет сервер по номерам её уроков: «02 · Signals, 06 · HTTP…» */
    protected readonly modulesLabel = computed(() =>
        (this.store.article()?.modules ?? [])
            .map((module) =>
                this.translate('article.moduleRef', { number: module.number, title: module.title }),
            )
            .join(', '),
    );

    constructor() {
        effect(() => {
            const id = this.articleId();
            // untracked: load() читает и пишет сигналы стора — effect зависит только от id
            untracked(() => this.store.load(id));
        });
    }

    protected retry(): void {
        this.store.load(this.articleId());
    }
}
