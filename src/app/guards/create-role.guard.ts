import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { map } from 'rxjs/operators';

import { UserStore } from '@entities/user';

import { UserRole } from '@shared/api/contracts';
import { RouteBuilder } from '@shared/config/routes.config';

import { ensureUserLoaded } from './ensure-user-loaded';

/**
 * Фабрика гвардов по роли. Новая роль на бекенде => одна строка
 * в конфиге роутов, без копипасты логики загрузки сессии.
 */
export function createRoleGuard(allowedRoles: readonly UserRole[]): CanActivateFn {
    return (): ReturnType<CanActivateFn> => {
        const router = inject(Router);
        const userStore = inject(UserStore);

        return ensureUserLoaded(userStore).pipe(
            map(() => {
                const role = userStore.profile()?.role;
                const allowed = role !== undefined && allowedRoles.includes(role);

                return allowed ? true : router.createUrlTree([RouteBuilder.HOME()]);
            }),
        );
    };
}

/** Роль читается из профиля (JWT-пейлоад: sub/email/role), а не декодируется на клиенте. */
export const adminGuard: CanActivateFn = createRoleGuard(['ADMIN']);
