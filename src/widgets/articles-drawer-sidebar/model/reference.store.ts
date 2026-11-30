import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';

import { CourseDataStore } from '@entities/course';
import {
    CurriculumApiService,
    DEFAULT_REFERENCE_FILTER,
    ReferenceContext,
    ReferenceFilter,
    ReferenceResult,
    applyReferenceFilter,
    availableScopes,
    moduleOfLesson,
    widerScope,
} from '@entities/curriculum';

import { getErrorMessage } from '@shared/api/api-error';
import { ArticleLessonRef, CourseArticleCatalog } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

/**
 * Состояние справочника на странице курса: каталог статей курса и фильтр.
 * Провайдится на виджете. CourseDataStore — необязательная зависимость: вне страницы
 * курса виджет показывает только дерево «Все статьи».
 *
 * Каталог (все статьи курса с кодом) грузится один раз на курс и только когда
 * справочник открыт. Область, типы и поиск применяются на клиенте — без запросов.
 */
@Injectable()
export class ReferenceStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(CurriculumApiService);
    private readonly course = inject(CourseDataStore, { optional: true });

    private readonly activeState = signal(false);
    private readonly catalogState = signal<CourseArticleCatalog | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly filterState = signal<ReferenceFilter>(DEFAULT_REFERENCE_FILTER);
    private readonly request = createLatestRequest();

    readonly catalog = this.catalogState.asReadonly();
    readonly error = this.errorState.asReadonly();
    readonly isLoading = this.request.loading;
    readonly filter = this.filterState.asReadonly();

    /** Справочник открыт на странице курса — фильтр доступен */
    readonly hasCourseContext = computed(() => !!this.course?.slug());

    private readonly activeLesson = computed(() => {
        const id = this.course?.activeLessonId();
        return this.course?.lessons().find((lesson) => lesson.id === id) ?? null;
    });

    readonly lessonNumber = computed(() => this.activeLesson()?.sequenceOrder ?? null);

    /** Модуль урока — из скелета (sectionId вычислил сервер), не по диапазонам на клиенте */
    readonly context = computed((): ReferenceContext => {
        const catalog = this.catalogState();
        return {
            lessonNumber: this.lessonNumber(),
            module: catalog
                ? moduleOfLesson(catalog, this.activeLesson()?.sectionId ?? null)
                : null,
        };
    });

    readonly scopes = computed(() => availableScopes(this.context()));

    readonly result = computed((): ReferenceResult | null => {
        const catalog = this.catalogState();
        return catalog ? applyReferenceFilter(catalog, this.filterState(), this.context()) : null;
    });

    /** Ничего не нашлось — куда расширить поиск */
    readonly widerScope = computed(() => {
        const result = this.result();
        return result && result.total === 0 ? widerScope(result.scope, this.context()) : null;
    });

    constructor() {
        effect(() => {
            const active = this.activeState();
            const slug = this.course?.slug() ?? null;
            untracked(() => {
                if (active && slug) this.load(slug);
            });
        });
    }

    /** Вызывается виджетом при открытии/закрытии справочника */
    setActive(active: boolean): void {
        this.activeState.set(active);
    }

    setFilter(filter: ReferenceFilter): void {
        this.filterState.set(filter);
    }

    /** После удаления статьи админом или ошибки загрузки */
    refresh(): void {
        const slug = this.course?.slug();
        if (slug) this.load(slug, true);
    }

    /** «Смотреть в уроке N»: true — урок найден и выбран */
    selectLessonByNumber(lessonNumber: number): boolean {
        const lesson = this.course?.lessons().find((item) => item.sequenceOrder === lessonNumber);
        if (!this.course || !lesson) return false;
        this.course.selectLesson(lesson.id);
        return true;
    }

    /** «Смотреть в уроке N» из статьи: true — урок этого же курса, выбран на месте */
    selectLesson(ref: ArticleLessonRef): boolean {
        if (!this.course || this.course.slug() !== ref.courseSlug) return false;
        this.course.selectLesson(ref.id);
        return true;
    }

    private load(slug: string, force = false): void {
        if (!force && this.catalogState()?.courseSlug === slug) return;

        this.errorState.set(null);
        this.request.run(this.api.getCourseCatalog(slug), {
            next: (catalog) => this.catalogState.set(catalog),
            error: (err: unknown) => {
                this.catalogState.set(null);
                this.errorState.set(
                    getErrorMessage(err, this.translate('reference.errors.course')),
                );
            },
        });
    }
}
