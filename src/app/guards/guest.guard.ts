import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { map } from 'rxjs/operators';

import { UserStore } from '@entities/user';

import { RouteBuilder } from '@shared/config/routes.config';

import { ensureUserLoaded } from './ensure-user-loaded';

/**
 * Для страниц, доступных только гостю (логин и т.п.).
 * Уже вошедшего — на главную. Ждёт загрузку сессии, поэтому гонки
 * «холодный старт, isAuthenticated() ещё false» больше нет.
 */
export const guestGuard: CanActivateFn = () => {
    const router = inject(Router);

    return ensureUserLoaded(inject(UserStore)).pipe(
        map((isAuthenticated) =>
            isAuthenticated ? router.createUrlTree([RouteBuilder.COURSE_CATALOG()]) : true,
        ),
    );
};
