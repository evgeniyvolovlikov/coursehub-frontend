import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { map } from 'rxjs/operators';

import { UserStore } from '@entities/user';

import { RouteBuilder } from '@shared/config/routes.config';

import { ensureUserLoaded } from './ensure-user-loaded';

/**
 * Требует сессию. Гостя — на главную.
 *
 * Сессия access_token живёт 15 минут, refresh_token — 7 дней
 * с ротацией. Протухший access продлевает apiInterceptor через POST /auth/refresh,
 * поэтому 401 здесь означает «сессии нет совсем», а не «истёк токен».
 * returnUrl намеренно не храним: после OAuth бекенд редиректит на фиксированный
 * OAUTH_REDIRECT_PATH (/auth/callback), сохранённый returnUrl туда не дойдёт.
 */
export const authGuard: CanActivateFn = () => {
    const router = inject(Router);

    return ensureUserLoaded(inject(UserStore)).pipe(
        map((isAuthenticated) =>
            isAuthenticated ? true : router.createUrlTree([RouteBuilder.HOME()]),
        ),
    );
};
