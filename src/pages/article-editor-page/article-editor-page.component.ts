import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';

import { ArticleNavigationManagementComponent } from '@features/article-navigation-management';
import { ManageArticleComponent } from '@features/manage-article';

import { UnsavedChangesAware } from '@shared/utils/lib/unsaved-changes';

import { ArticleManagementListComponent } from './article-management-list.component';

@Component({
    selector: 'app-article-editor-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './article-editor-page.component.html',
    styleUrl: './article-editor-page.component.scss',
    imports: [
        ArticleNavigationManagementComponent,
        ManageArticleComponent,
        ArticleManagementListComponent,
    ],
})
export class ArticleEditorPageComponent implements UnsavedChangesAware {
    readonly id = input<string | undefined>();

    private readonly manageArticle = viewChild(ManageArticleComponent);

    /** Проверяет маршрутный гвард unsavedChangesGuard перед уходом со страницы */
    hasUnsavedChanges(): boolean {
        return this.manageArticle()?.hasUnsavedChanges() ?? false;
    }
}
