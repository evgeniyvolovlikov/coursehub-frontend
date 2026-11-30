import { Injectable, inject, signal } from '@angular/core';

import { getErrorMessage } from '@shared/api/api-error';
import { CourseArticleCoverage } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { CurriculumApiService } from '../api/curriculum-api.service';

/**
 * Обзорная таблица силлабуса. Не root: провайдится там, где таблица показывается.
 * Агрегаты (статей по модулям, итог) не пересчитываются на клиенте — только ответ сервера,
 * поэтому таблица на сайте не может разойтись с аналитикой бекенда.
 */
@Injectable()
export class CourseCoverageStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(CurriculumApiService);

    private readonly coverageState = signal<CourseArticleCoverage | null>(null);
    private readonly slugState = signal<string | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly request = createLatestRequest();

    readonly coverage = this.coverageState.asReadonly();
    readonly error = this.errorState.asReadonly();
    readonly isLoading = this.request.loading;

    /** force — после правок в админке (диапазоны модулей, уроки статьи) */
    load(slug: string, force = false): void {
        if (!force && this.slugState() === slug && this.coverageState()) return;

        this.errorState.set(null);
        if (this.slugState() !== slug) this.coverageState.set(null);

        this.request.run(this.api.getCourseCoverage(slug), {
            next: (coverage) => {
                this.slugState.set(slug);
                this.coverageState.set(coverage);
            },
            error: (err: unknown) =>
                this.errorState.set(
                    getErrorMessage(err, this.translate('curriculum.errors.coverage')),
                ),
        });
    }
}
