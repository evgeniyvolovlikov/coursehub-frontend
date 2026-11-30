import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';

import { CourseDataStore } from '@entities/course';
import { CurriculumApiService } from '@entities/curriculum';

import { getErrorMessage } from '@shared/api/api-error';
import { ArticleLessonRef, LessonPanelArticles } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

/**
 * Статьи боковой панели для активного урока страницы курса.
 * Провайдится на виджете справочника. CourseDataStore — необязательная зависимость:
 * вне страницы курса виджет показывает только «Все статьи».
 *
 * Панель грузится лениво — только пока справочник открыт, и заново при смене урока.
 */
@Injectable()
export class LessonArticlesPanelStore {
    private readonly translate = injectTranslate();
    private readonly api = inject(CurriculumApiService);
    private readonly course = inject(CourseDataStore, { optional: true });

    private readonly activeState = signal(false);
    private readonly panelState = signal<LessonPanelArticles | null>(null);
    private readonly errorState = signal<string | null>(null);
    private readonly request = createLatestRequest();

    readonly panel = this.panelState.asReadonly();
    readonly error = this.errorState.asReadonly();
    readonly isLoading = this.request.loading;
    /** Справочник открыт на странице курса: есть урок, к которому можно показать статьи */
    readonly hasLessonContext = computed(() => !!this.course?.activeLessonId());

    readonly activeLessonNumber = computed(() => {
        const id = this.course?.activeLessonId();
        return this.course?.lessons().find((lesson) => lesson.id === id)?.sequenceOrder ?? null;
    });

    constructor() {
        effect(() => {
            const active = this.activeState();
            const slug = this.course?.slug() ?? null;
            const lessonId = this.course?.activeLessonId() ?? null;
            untracked(() => {
                if (active && slug && lessonId) this.load(slug, lessonId);
            });
        });
    }

    /** Вызывается виджетом при открытии/закрытии справочника */
    setActive(active: boolean): void {
        this.activeState.set(active);
    }

    /** После удаления статьи админом: панель могла измениться */
    refresh(): void {
        const slug = this.course?.slug();
        const lessonId = this.course?.activeLessonId();
        if (slug && lessonId) this.load(slug, lessonId, true);
    }

    /** «Смотреть в уроке N» из панели: true — урок найден и выбран */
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

    private load(slug: string, lessonId: string, force = false): void {
        if (!force && this.panelState()?.lessonId === lessonId) return;

        this.errorState.set(null);
        this.request.run(this.api.getLessonPanel(slug, lessonId), {
            next: (panel) => this.panelState.set(panel),
            error: (err: unknown) => {
                this.panelState.set(null);
                this.errorState.set(
                    getErrorMessage(err, this.translate('reference.errors.lesson')),
                );
            },
        });
    }
}
