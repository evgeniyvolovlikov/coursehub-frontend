import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { AccordionComponent } from '@shared/ui/accordion';
import { BadgeComponent } from '@shared/ui/badge';
import { ButtonComponent } from '@shared/ui/button';
import { IconComponent } from '@shared/ui/icon';

import { NavigationStore } from '../../model/navigation.store';

/**
 * Дерево навигации из NavigationStore. API-логики нет; выбор/редактирование/удаление — события.
 * Изменено: ссылка-псевдокнопка → <button> (LinkComponent больше не нужен),
 * импорт AccordionComponent через public API (`@shared/ui/accordion`), а не из файла компонента.
 */
@Component({
    selector: 'app-article-navigation',
    standalone: true,
    imports: [BadgeComponent, AccordionComponent, ButtonComponent, IconComponent, TranslocoPipe],
    templateUrl: './article-navigation.component.html',
    styleUrl: './article-navigation.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArticleNavigationComponent {
    private readonly store = inject(NavigationStore);

    /** Выбранная статья — для подсветки */
    readonly selectedId = input<string | null>(null);
    /** Админ-действия (редактировать/удалить) */
    readonly isAdmin = input<boolean>(false);

    readonly articleSelected = output<string>();
    readonly editArticle = output<string>();
    readonly deleteArticle = output<string>();

    protected readonly tree = this.store.tree;
    protected readonly isLoading = this.store.isLoading;
    protected readonly error = this.store.treeError;
    protected readonly hasContent = computed(() => this.tree().length > 0);

    constructor() {
        this.store.load();
    }

    protected onArticleClick(id: string): void {
        this.articleSelected.emit(id);
    }

    protected onEditArticle(id: string, event: Event): void {
        event.stopPropagation();
        this.editArticle.emit(id);
    }

    protected onDeleteArticle(id: string, event: Event): void {
        event.stopPropagation();
        this.deleteArticle.emit(id);
    }

    /** БЫЛО: load() — после ошибки флаг «загружено» мог не дать повторить запрос */
    protected retry(): void {
        this.store.refresh();
    }
}
