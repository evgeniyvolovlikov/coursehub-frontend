import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { NotificationsBellComponent } from '@features/notifications-bell';

import { AuthStore, UserStore } from '@entities/user';

import { injectDemoMode } from '@shared/config/environment.config';
import { FEATURES } from '@shared/config/features.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { injectTranslate } from '@shared/i18n';
import { AvatarComponent } from '@shared/ui/avatar';
import { ButtonComponent } from '@shared/ui/button';
import { DropdownComponent } from '@shared/ui/dropdown';
import { IconComponent } from '@shared/ui/icon';
import { LogoComponent } from '@shared/ui/logo';

@Component({
    selector: 'app-header',
    standalone: true,
    imports: [
        ButtonComponent,
        LogoComponent,
        IconComponent,
        DropdownComponent,
        AvatarComponent,
        NotificationsBellComponent,
        TranslocoPipe,
    ],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
    private readonly translate = injectTranslate();
    private readonly router = inject(Router);
    private readonly authStore = inject(AuthStore);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly userStore = inject(UserStore);
    protected readonly features = FEATURES;
    protected readonly demoMode = injectDemoMode();

    protected readonly avatarUrl = this.userStore.avatarUrl;
    protected readonly userName = computed(
        () => this.userStore.username() ?? this.translate('header.defaultUser'),
    );
    protected openAuth(): void {
        this.userStore.openAuthModal();
    }

    protected logout(): void {
        this.authStore.logout().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }

    protected openProfile(): void {
        void this.router.navigateByUrl(RouteBuilder.ACCOUNT_OVERVIEW());
    }

    protected openCatalog(): void {
        void this.router.navigateByUrl(RouteBuilder.COURSE_CATALOG());
    }

    protected createCourse(): void {
        void this.router.navigateByUrl(RouteBuilder.COURSE_CREATE());
    }

    protected createArticle(): void {
        void this.router.navigateByUrl(RouteBuilder.ARTICLE_CREATE());
    }
}
