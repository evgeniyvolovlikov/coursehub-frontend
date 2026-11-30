import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { UserStore } from '@entities/user';

import { injectDemoMode } from '@shared/config/environment.config';
import { FEATURES } from '@shared/config/features.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { IconComponent } from '@shared/ui/icon';

import { ACCOUNT_NAV_ITEMS, type AccountNavItem } from '../lib/account-navigation.config';

@Component({
    selector: 'app-account-navigation',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, RouterLinkActive, IconComponent, TranslocoPipe],
    templateUrl: './account-navigation.component.html',
    styleUrl: './account-navigation.component.scss',
})
export class AccountNavigationComponent {
    private readonly demoMode = injectDemoMode();
    private readonly isAdmin = inject(UserStore).isAdmin;

    protected readonly items = computed<readonly AccountNavItem[]>(() => {
        const items = ACCOUNT_NAV_ITEMS.filter(
            (item) =>
                (!item.adminOnly || this.isAdmin()) &&
                (!this.demoMode || item.path !== RouteBuilder.ACCOUNT_LIBRARY()),
        ).map((item) =>
            this.demoMode && this.isAdmin() && item.path === RouteBuilder.ACCOUNT_COURSES()
                ? { ...item, label: 'marketplace.manageCourses' }
                : item,
        );
        if (this.demoMode && this.isAdmin() && FEATURES.contentEditor) {
            const index = items.findIndex((item) => item.path === RouteBuilder.ACCOUNT_COURSES());
            items.splice(index + 1, 0, {
                path: RouteBuilder.ARTICLE_CREATE(),
                label: 'articleManagement.title',
                icon: 'file-text',
            });
        }
        return items;
    });
}
