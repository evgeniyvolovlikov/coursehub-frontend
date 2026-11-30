import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    NavigationCancel,
    NavigationEnd,
    NavigationError,
    NavigationStart,
    Router,
    RouterOutlet,
} from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';
import { filter, map, of, switchMap, timer } from 'rxjs';

import { AuthByOauthComponent } from '@features/auth-by-oauth';
import { CookieConsentBannerComponent } from '@features/cookie-consent';

import { UserStore } from '@entities/user';

import { injectDemoMode } from '@shared/config/environment.config';
import { AnalyticsService } from '@shared/lib/analytics';
import { LoaderService } from '@shared/stores/loader.service';
import { ConfirmDialogComponent } from '@shared/ui/confirm-dialog';
import { LoaderComponent } from '@shared/ui/loader';
import { ToastComponent } from '@shared/ui/toast';

import { DemoFooterComponent } from './demo-footer.component';

/** Быстрые переходы (кэшированные lazy-чанки) не должны мигать оверлеем */
const LOADER_DELAY_MS = 150;

@Component({
    selector: 'app-root',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterOutlet,
        ToastComponent,
        LoaderComponent,
        ConfirmDialogComponent,
        AuthByOauthComponent,
        CookieConsentBannerComponent,
        TranslocoPipe,
        DemoFooterComponent,
    ],
    template: `
        @if (loaderService.isLoading()) {
            <app-loader [label]="'a11y.pageLoading' | transloco" />
        }
        <router-outlet />
        @if (demoMode) {
            <app-demo-footer />
        }
        <app-toast />
        <app-confirm-dialog />
        <app-auth-by-oauth
            [isOpen]="userStore.isAuthModalOpen()"
            (isOpenChange)="onAuthOpenChange($event)"
        />
        @if (!demoMode) {
            <app-cookie-consent-banner />
        }
    `,
})
export class AppComponent {
    protected readonly demoMode = injectDemoMode();
    protected readonly loaderService = inject(LoaderService);
    protected readonly userStore = inject(UserStore);

    private readonly analytics = inject(AnalyticsService);

    constructor() {
        const router = inject(Router);

        // Просмотр страницы — по завершённой навигации, путь без query (своя аналитика)
        router.events
            .pipe(
                filter((event): event is NavigationEnd => event instanceof NavigationEnd),
                takeUntilDestroyed(),
            )
            .subscribe((event) => this.analytics.trackPageView(event.urlAfterRedirects));

        router.events
            .pipe(
                filter(
                    (event) =>
                        event instanceof NavigationStart ||
                        event instanceof NavigationEnd ||
                        event instanceof NavigationCancel ||
                        event instanceof NavigationError,
                ),
                switchMap((event) =>
                    event instanceof NavigationStart
                        ? timer(LOADER_DELAY_MS).pipe(map(() => true))
                        : of(false),
                ),
                takeUntilDestroyed(),
            )
            .subscribe((isNavigating) =>
                isNavigating ? this.loaderService.show() : this.loaderService.hide(),
            );
    }

    protected onAuthOpenChange(open: boolean): void {
        if (open) {
            this.userStore.openAuthModal();
        } else {
            this.userStore.closeAuthModal();
        }
    }
}
