import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';

import { CourseLandingComponent } from '@widgets/course-landing';

import { injectDemoMode } from '@shared/config/environment.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { SeoService } from '@shared/lib/seo';

/**
 * Главная. Мета-теги — до первого рендера (в конструкторе): при SSR они попадают
 * в HTML ответа, и краулеры соцсетей без JS видят заголовок, описание и превью.
 */
@Component({
    selector: 'app-landing-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CourseLandingComponent],
    template: '<app-course-landing />',
})
export class LandingPageComponent {
    constructor() {
        const seo = inject(SeoService);
        const transloco = inject(TranslocoService);
        const demoMode = injectDemoMode();
        const title = transloco.translate(
            demoMode ? 'templateLanding.seoTitle' : 'seo.landingTitle',
        );
        const description = transloco.translate(
            demoMode ? 'templateLanding.seoDescription' : 'seo.landingDescription',
        );

        seo.setPage({
            title,
            description,
            path: RouteBuilder.HOME(),
            jsonLd: null,
        });
    }
}
