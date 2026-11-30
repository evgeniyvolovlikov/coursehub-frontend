import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    OnInit,
    inject,
    input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { AuthStore } from '@entities/user';

import { RouteBuilder } from '@shared/config/routes.config';
import { injectTranslate } from '@shared/i18n';
import { ToastStore } from '@shared/ui/toast';

/**
 * Коды из OAuthCallbackExceptionFilter бекенда (`?error=<code>`).
 * Причину бекенд намеренно не раскрывает — только машиночитаемый код.
 */
const OAUTH_ERROR_KEYS: Readonly<Record<string, string>> = {
    access_denied: 'auth.callback.denied',
    auth_failed: 'auth.callback.failed',
    server_error: 'auth.callback.serverError',
};
const FALLBACK_ERROR_KEY = 'auth.callback.failed';

/**
 * Точка возврата с OAuth.
 *
 * Сверено с бекендом: успех → redirect на CLIENT_URL + OAUTH_REDIRECT_PATH (cookie уже стоят),
 * ошибка → CLIENT_URL + OAUTH_FAILURE_REDIRECT_PATH + `?error=code`.
 * ⚠ Дефолты бекенда — '/' и '/login'. Маршрута /login на фронте нет, поэтому неудачный
 * вход молча уводил на главную. Требуемая конфигурация бекенда:
 *   OAUTH_REDIRECT_PATH=/auth/callback
 *   OAUTH_FAILURE_REDIRECT_PATH=/auth/callback
 *
 * БЫЛО: fire-and-forget initializeSession() и немедленный redirect — курс рендерился гостевым.
 */
@Component({
    selector: 'app-auth-callback-page',
    imports: [TranslocoPipe],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p role="status">{{ 'auth.callback.working' | transloco }}</p>`,
})
export class AuthCallbackPageComponent implements OnInit {
    private readonly translate = injectTranslate();
    private readonly router = inject(Router);
    private readonly toast = inject(ToastStore);
    private readonly authStore = inject(AuthStore);
    private readonly destroyRef = inject(DestroyRef);

    /** `?error=` — через withComponentInputBinding */
    readonly error = input<string | undefined>();

    ngOnInit(): void {
        const errorCode = this.error();
        if (errorCode) {
            this.toast.error(this.translate(OAUTH_ERROR_KEYS[errorCode] ?? FALLBACK_ERROR_KEY));
            this.leave(RouteBuilder.HOME());
            return;
        }

        this.authStore
            .initializeSession()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isAuthenticated) => {
                if (!isAuthenticated) this.toast.error(this.translate(FALLBACK_ERROR_KEY));
                this.leave(isAuthenticated ? RouteBuilder.COURSE_CATALOG() : RouteBuilder.HOME());
            });
    }

    private leave(url: string): void {
        // replaceUrl: «Назад» не должен возвращать на callback
        void this.router.navigateByUrl(url, { replaceUrl: true });
    }
}
