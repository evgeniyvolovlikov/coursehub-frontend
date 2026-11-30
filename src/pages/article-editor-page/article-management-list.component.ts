import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { ArticleApiService } from '@entities/article';
import { NavigationStore } from '@entities/navigation';
import { UserStore } from '@entities/user';

import { ArticleListItem } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { RouteBuilder } from '@shared/config/routes.config';
import { injectTranslate } from '@shared/i18n';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';
import { CardComponent } from '@shared/ui/card';
import { ToastStore } from '@shared/ui/toast';

const PAGE_SIZE = 20;

/** Existing editor entry point: all statuses, not only published navigation items. */
@Component({
    selector: 'app-article-management-list',
    standalone: true,
    imports: [RouterLink, TranslocoPipe, ButtonComponent, CardComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './article-management-list.component.html',
    styleUrl: './article-management-list.component.scss',
})
export class ArticleManagementListComponent {
    private readonly api = inject(ArticleApiService);
    private readonly navigation = inject(NavigationStore);
    private readonly user = inject(UserStore);
    private readonly destroyRef = inject(DestroyRef);
    private readonly confirm = inject(ConfirmService);
    private readonly translate = injectTranslate();
    private readonly toast = inject(ToastStore);
    private readonly request = createLatestRequest();
    protected readonly items = signal<ArticleListItem[]>([]);
    protected readonly total = signal(0);
    protected readonly offset = signal(0);
    protected readonly pageSize = PAGE_SIZE;
    protected readonly loading = this.request.loading;
    protected readonly failed = signal(false);
    protected readonly deleting = signal(false);
    protected readonly routes = RouteBuilder;

    constructor() {
        this.load();
    }

    protected load(offset = this.offset()): void {
        if (!this.user.isAdmin()) return;
        this.failed.set(false);
        this.request.run(this.api.getArticles({ limit: PAGE_SIZE, offset }), {
            next: (page) => {
                this.items.set(page.items);
                this.total.set(page.total);
                this.offset.set(offset);
            },
            error: () => this.failed.set(true),
        });
    }

    protected async remove(article: ArticleListItem): Promise<void> {
        if (!this.user.isAdmin() || this.deleting()) return;
        this.deleting.set(true);
        const confirmed = await this.confirm.confirm({
            title: this.translate('articleManagement.deleteTitle', { title: article.title }),
            message: this.translate('articleManagement.deleteMessage'),
            confirmLabel: this.translate('common.actions.delete'),
            tone: 'danger',
        });
        if (!confirmed || !this.user.isAdmin()) {
            this.deleting.set(false);
            return;
        }
        this.api
            .deleteArticle(article.id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.deleting.set(false);
                    this.navigation.refresh();
                    const lastOffset = Math.max(
                        0,
                        Math.floor((this.total() - 2) / PAGE_SIZE) * PAGE_SIZE,
                    );
                    this.load(Math.min(this.offset(), lastOffset));
                    this.toast.success(this.translate('articleManagement.deleted'));
                },
                error: () => {
                    this.deleting.set(false);
                    this.toast.error(this.translate('articleManagement.error'));
                },
            });
    }
}
