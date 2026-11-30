import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { catchError, map, of } from 'rxjs';

import { CourseApiService } from '@entities/course';
import { UserStore } from '@entities/user';

import { canAuthorEdit } from '@shared/api/contracts';
import { RouteBuilder } from '@shared/config/routes.config';

/** Проверка UI; окончательное решение о записи всегда принимает backend. */
export const courseOwnerGuard: CanActivateFn = (route) => {
    const user = inject(UserStore);
    const router = inject(Router);
    const api = inject(CourseApiService);
    const slug = route.paramMap.get('slug') ?? route.parent?.paramMap.get('slug');
    const denied = router.createUrlTree([RouteBuilder.ACCOUNT_COURSES()]);

    if (user.isAdmin()) return true;
    if (!slug) return denied;

    return api.listOwned().pipe(
        map((courses) =>
            courses.some((course) => course.slug === slug && canAuthorEdit(course)) ? true : denied,
        ),
        catchError(() => of(denied)),
    );
};
