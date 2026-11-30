import { Injectable, inject, signal } from '@angular/core';

import { getErrorMessage } from '@shared/api/api-error';
import { CourseProgressStats } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { CourseApiService } from '../api/course-api.service';

/**
 * Прогресс курса для страницы аккаунта.
 * БЫЛО: ручные loading/finalize + takeUntilDestroyed, но без отмены предыдущего запроса:
 * reload() поверх load() давал гонку — побеждал не последний, а самый медленный ответ.
 * СТАЛО: createLatestRequest (как во всех остальных сторах).
 */
@Injectable()
export class CourseProgressStore {
    private readonly translate = injectTranslate();
    private readonly courseApi = inject(CourseApiService);

    private readonly progressState = signal<CourseProgressStats | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly request = createLatestRequest();
    private loadedSlug: string | null = null;

    readonly progress = this.progressState.asReadonly();
    readonly loading = this.request.loading;
    readonly error = this.errorState.asReadonly();

    clear(): void {
        this.request.cancel();
        this.loadedSlug = null;
        this.progressState.set(null);
        this.errorState.set(null);
    }

    load(slug: string): void {
        if (this.loadedSlug === slug) return;
        this.reload(slug);
    }

    reload(slug: string): void {
        this.loadedSlug = slug;
        this.errorState.set(null);

        this.request.run(this.courseApi.getCourseProgress(slug), {
            next: (progress) => this.progressState.set(progress),
            error: (err: unknown) => {
                this.loadedSlug = null; // разрешаем повтор
                this.progressState.set(null);
                this.errorState.set(getErrorMessage(err, this.translate('course.errors.progress')));
            },
        });
    }
}
