import { Injectable, Signal, computed, inject } from '@angular/core';

import { CourseDataStore } from '@entities/course';
import { UserStore } from '@entities/user';

import {
    CourseProgressStats,
    CourseSkeletonLesson,
    CourseSkeletonSection,
} from '@shared/api/contracts';
import { isModuleInDevelopment } from '@shared/lib/curriculum/lesson-readiness';

/**
 * Состоянием не владеет — проекция CourseDataStore для сайдбара.
 * Провайдится на CoursePageComponent: десктоп и мобильный drawer делят один инстанс.
 */
@Injectable()
export class CourseSidebarStore {
    private readonly dataStore = inject(CourseDataStore);
    private readonly userStore = inject(UserStore);

    readonly courseTitle: Signal<string> = computed(() => this.dataStore.course()?.title ?? '');
    readonly sections: Signal<CourseSkeletonSection[]> = this.dataStore.sections;
    /** Уроки без секции — показываются отдельной группой в конце списка */
    readonly unsectionedLessons: Signal<CourseSkeletonLesson[]> = this.dataStore.unsectionedLessons;
    readonly hasLessons = computed(() => this.dataStore.lessons().length > 0);
    readonly activeLessonId: Signal<string | null> = this.dataStore.activeLessonId;
    readonly progress: Signal<CourseProgressStats> = this.dataStore.progressStats;
    readonly isLoading: Signal<boolean> = this.dataStore.loading;
    readonly error: Signal<string | null> = this.dataStore.error;

    /** Незаписанный урок открыть нельзя; админ открывает любой — проверить текст до записи */
    canOpen(lesson: CourseSkeletonLesson): boolean {
        return lesson.isReady || this.userStore.isAdmin();
    }

    /** Бейдж «В разработке»: в модуле ещё нет ни одного записанного урока */
    isInDevelopment(section: CourseSkeletonSection): boolean {
        return isModuleInDevelopment(section.lessons);
    }

    selectLesson(id: string): void {
        this.dataStore.selectLesson(id);
    }
}
