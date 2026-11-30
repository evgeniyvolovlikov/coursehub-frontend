import { InjectionToken, type Provider } from '@angular/core';

import { RouteBuilder } from '@shared/config/routes.config';

/**
 * Куда ведут основные кнопки лендинга: по умолчанию — в каталог курсов.
 * Переопределяется на уровне страницы или app.config, без правки виджета:
 *
 *   providers: [provideLandingLinks({ courseRoute: '/courses/demo-project-management' })]
 */
export interface LandingLinks {
    /** Каталог / страница курса — маршрут внутри приложения (routerLink) */
    readonly courseRoute: string;
}

export const LANDING_LINKS = new InjectionToken<LandingLinks>('LANDING_LINKS', {
    providedIn: 'root',
    factory: () => ({ courseRoute: RouteBuilder.COURSE_CATALOG() }),
});

export const provideLandingLinks = (links: LandingLinks): Provider => ({
    provide: LANDING_LINKS,
    useValue: links,
});
