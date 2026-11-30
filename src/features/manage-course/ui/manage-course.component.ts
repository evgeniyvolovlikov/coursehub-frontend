import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    OnInit,
    computed,
    effect,
    inject,
    input,
    signal,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';
import { Observable } from 'rxjs';

import {
    CourseDataStore,
    CourseFormComponent,
    CourseSectionManagerComponent,
    CourseSectionStore,
    createInitialCourseForm,
} from '@entities/course';
import { LessonAdminStore, LessonManagerComponent } from '@entities/lesson';
import { UserStore } from '@entities/user';

import { getErrorMessage } from '@shared/api/api-error';
import {
    CourseSkeleton,
    CourseSkeletonSection,
    CreateCourseSectionDto,
    CreateLessonDto,
    ReplaceModuleRangesDto,
    UpdateCourseSectionDto,
    UpdateLessonDto,
    canAuthorEdit,
} from '@shared/api/contracts';
import { RouteBuilder } from '@shared/config/routes.config';
import { injectTranslate } from '@shared/i18n';
import { coursePriceInput, parseCoursePrice } from '@shared/lib/course-price';
import { ButtonComponent } from '@shared/ui/button';
import { ToastStore } from '@shared/ui/toast';
import { revealInvalid } from '@shared/utils/lib/reveal-invalid';
import { UnsavedChangesAware, warnBeforeUnload } from '@shared/utils/lib/unsaved-changes';

/**
 * Фильтр списка уроков в админке:
 *  - ALL — все уроки курса;
 *  - UNSECTIONED — только уроки без секции;
 *  - строка — id секции.
 * БЫЛО: string | null, где null = «все», а уроков без секции в списке не было вообще.
 */
const LESSON_FILTER = { ALL: 'all', UNSECTIONED: 'unsectioned' } as const;
type LessonFilter =
    (typeof LESSON_FILTER)[keyof typeof LESSON_FILTER] | { readonly sectionId: string };

/**
 * Страница создания/редактирования курса. Данные и мутации — только через сторы.
 *
 * Изменения по сверке с бекендом:
 *  - B2: уроки без секции (skeleton.unsectionedLessons) видны в админке и в фильтре;
 *  - после create/update/delete урока скелет перезагружается — счётчики у секций,
 *    группировка и порядок совпадают с сервером (раньше обновлялся только плоский список);
 *  - навигация через navigateByUrl: `navigate(url.split('/'))` давал ведущий пустой сегмент.
 */
@Component({
    selector: 'app-manage-course',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ButtonComponent,
        CourseFormComponent,
        LessonManagerComponent,
        CourseSectionManagerComponent,
        TranslocoPipe,
    ],
    templateUrl: './manage-course.component.html',
    styleUrl: './manage-course.component.scss',
    providers: [CourseDataStore, LessonAdminStore, CourseSectionStore],
})
export class ManageCourseComponent implements OnInit, UnsavedChangesAware {
    private readonly translate = injectTranslate();
    readonly courseSlug = input<string | null>(null);

    private readonly fb = inject(NonNullableFormBuilder);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly toastStore = inject(ToastStore);
    protected readonly isAdmin = inject(UserStore).isAdmin;

    protected readonly courseStore = inject(CourseDataStore);
    protected readonly lessonStore = inject(LessonAdminStore);
    protected readonly sectionStore = inject(CourseSectionStore);

    protected readonly courseForm = createInitialCourseForm(this.fb);
    protected readonly isEditMode = computed(() => !!this.courseSlug());

    protected readonly courseId = computed(() => this.courseStore.course()?.id ?? null);
    protected readonly canEdit = computed(() => {
        const course = this.courseStore.course();
        return !this.isEditMode() || (!!course && (this.isAdmin() || canAuthorEdit(course)));
    });
    protected readonly sections = this.courseStore.sections;
    protected readonly unsectionedCount = computed(
        () => this.courseStore.unsectionedLessons().length,
    );

    /** Номера всех уроков курса: следующий номер и покрытие диапазонами модулей */
    protected readonly lessonNumbers = computed(() =>
        this.courseStore.lessons().map((lesson) => lesson.sequenceOrder),
    );
    protected readonly maxLessonNumber = computed(() => {
        const numbers = this.lessonNumbers();
        return numbers.length > 0 ? Math.max(...numbers) : null;
    });

    protected readonly editingSection = signal<CourseSkeletonSection | null>(null);
    protected readonly lessonFilter = signal<LessonFilter>(LESSON_FILTER.ALL);

    protected readonly isAllSelected = computed(() => this.lessonFilter() === LESSON_FILTER.ALL);
    protected readonly isUnsectionedSelected = computed(
        () => this.lessonFilter() === LESSON_FILTER.UNSECTIONED,
    );

    /** Подсветка в списке секций: только когда фильтр — конкретная секция */
    protected readonly selectedSectionId = computed(() => {
        const filter = this.lessonFilter();
        return typeof filter === 'object' ? filter.sectionId : null;
    });

    protected readonly displayedLessons = computed(() => {
        const filter = this.lessonFilter();
        const lessons = this.lessonStore.lessons();

        if (filter === LESSON_FILTER.ALL) return lessons;
        if (filter === LESSON_FILTER.UNSECTIONED) {
            return lessons.filter((lesson) => lesson.sectionId === null);
        }
        return lessons.filter((lesson) => lesson.sectionId === filter.sectionId);
    });

    /** Патчим форму один раз на курс: перезагрузки скелета не должны затирать правки */
    private patchedCourseId: string | null = null;
    /** Гард по ССЫЛКЕ: после перезагрузки скелет — новый объект, и уроки синхронизируются заново */
    private lastSyncedSkeleton: CourseSkeleton | null = null;

    constructor() {
        warnBeforeUnload(() => this.hasUnsavedChanges());

        effect(() => {
            const course = this.courseStore.course();
            if (!course) return;
            untracked(() => this.syncWithSkeleton(course));
        });
    }

    hasUnsavedChanges(): boolean {
        return this.courseForm.dirty;
    }

    ngOnInit(): void {
        const slug = this.courseSlug();
        if (slug) {
            this.courseStore.load(slug);
        } else {
            this.courseStore.clearCourse();
            this.patchedCourseId = null;
            this.lastSyncedSkeleton = null;
        }
    }

    // ─── Фильтр уроков ───────────────────────────

    protected selectSection(id: string): void {
        this.lessonFilter.set({ sectionId: id });
    }

    protected showAllLessons(): void {
        this.lessonFilter.set(LESSON_FILTER.ALL);
    }

    protected showUnsectionedLessons(): void {
        this.lessonFilter.set(LESSON_FILTER.UNSECTIONED);
    }

    // ─── Курс ────────────────────────────────────

    protected handleSaveCourse(): void {
        if (!this.canEdit()) return;
        if (this.courseForm.invalid) {
            revealInvalid(this.courseForm);
            return;
        }

        if (this.courseStore.saving()) return;
        const editing = this.isEditMode() ? this.courseStore.course() : null;
        if (this.isEditMode() && !editing) return;

        const { isPublished, priceRub, ...fields } = this.courseForm.getRawValue();
        const priceMinor = parseCoursePrice(priceRub);
        if (priceMinor === null) return;
        const priced = { ...fields, priceMinor };
        const dto =
            this.isAdmin() && (!editing || editing.isPublished !== isPublished)
                ? { ...priced, isPublished }
                : priced;
        const request$ = editing
            ? this.courseStore.updateCourse(editing.id, dto)
            : this.courseStore.createCourse(dto);

        request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (course) => {
                this.courseForm.markAsPristine();
                this.toastStore.success(
                    this.translate(
                        editing
                            ? 'courseAdmin.toast.courseUpdated'
                            : 'courseAdmin.toast.courseCreated',
                    ),
                );
                void this.router.navigateByUrl(
                    editing
                        ? RouteBuilder.COURSE_DETAILS(course.slug)
                        : RouteBuilder.COURSE_EDIT(course.slug),
                );
            },
            error: (err: unknown) =>
                this.toastError(err, this.translate('courseAdmin.errors.saveCourse')),
        });
    }

    protected handleCancel(): void {
        const slug = this.courseStore.course()?.slug;
        void this.router.navigateByUrl(
            slug ? RouteBuilder.COURSE_DETAILS(slug) : RouteBuilder.ACCOUNT_COURSES(),
        );
    }

    // ─── Секции курса ────────────────────────────

    protected handleRequestEditSection(section: CourseSkeletonSection): void {
        this.editingSection.set(section);
    }

    protected handleCancelEditSection(): void {
        this.editingSection.set(null);
    }

    protected handleCreateSection(dto: CreateCourseSectionDto): void {
        const courseId = this.courseId();
        if (!courseId) return;
        this.runAndReload(
            this.sectionStore.createSection(courseId, dto),
            this.translate('courseAdmin.toast.sectionCreated'),
        );
    }

    protected handleUpdateSection({ id, dto }: { id: string; dto: UpdateCourseSectionDto }): void {
        this.runAndReload(
            this.sectionStore.updateSection(id, dto),
            this.translate('courseAdmin.toast.sectionUpdated'),
        );
    }

    protected handleDeleteSection(sectionId: string): void {
        this.runAndReload(
            this.sectionStore.deleteSection(sectionId),
            this.translate('courseAdmin.toast.sectionDeleted'),
            () => {
                // Уроки удалённой секции бекенд переносит в «без раздела» (FK ON DELETE SET NULL)
                if (this.selectedSectionId() === sectionId) {
                    this.lessonFilter.set(LESSON_FILTER.UNSECTIONED);
                }
            },
        );
    }

    /**
     * Диапазоны модулей: сервер в той же транзакции пересчитывает модуль каждого урока,
     * поэтому после сохранения перезагружается скелет (группировка уроков по секциям).
     */
    protected handleReplaceModuleRanges(dto: ReplaceModuleRangesDto): void {
        const courseId = this.courseId();
        if (!courseId) return;

        this.sectionStore
            .replaceModuleRanges(courseId, dto)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: ({ lessonsReassigned }) => {
                    this.toastStore.success(
                        lessonsReassigned > 0
                            ? this.translate('courseAdmin.toast.rangesReassigned', {
                                  count: lessonsReassigned,
                              })
                            : this.translate('courseAdmin.toast.rangesSaved'),
                    );
                    this.reloadSkeleton();
                },
                // Список нарушений показывает форма диапазонов (sectionStore.error)
                error: () => undefined,
            });
    }

    // ─── Уроки ───────────────────────────────────

    protected handleRequestEdit(lessonId: string): void {
        const slug = this.courseStore.slug();
        if (slug) this.lessonStore.loadLessonDetail(slug, lessonId);
    }

    protected handleCancelEdit(): void {
        this.lessonStore.clearLessonDetail();
    }

    protected handleCreateLesson(dto: CreateLessonDto): void {
        const courseId = this.courseId();
        if (!courseId) return;
        this.runAndReload(
            this.lessonStore.createLesson(courseId, dto),
            this.translate('courseAdmin.toast.lessonCreated'),
        );
    }

    protected handleUpdateLesson({ id, dto }: { id: string; dto: UpdateLessonDto }): void {
        this.runAndReload(
            this.lessonStore.updateLesson(id, dto),
            this.translate('courseAdmin.toast.lessonUpdated'),
        );
    }

    protected handleDeleteLesson(lessonId: string): void {
        this.runAndReload(
            this.lessonStore.deleteLesson(lessonId),
            this.translate('courseAdmin.toast.lessonDeleted'),
        );
    }

    // ─── Внутреннее ──────────────────────────────

    /**
     * DRY: все мутации секций и уроков — «запрос → тост → перезагрузка скелета».
     * БЫЛО: уроки скелет не перезагружали — счётчики «N уроков» у секций и сайдбар
     * страницы курса расходились с сервером до ручного обновления страницы.
     */
    private runAndReload<T>(
        request$: Observable<T>,
        successMessage: string,
        onSuccess?: () => void,
    ): void {
        request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => {
                this.toastStore.success(successMessage);
                onSuccess?.();
                this.reloadSkeleton();
            },
            error: (err: unknown) =>
                this.toastError(err, this.translate('courseAdmin.errors.saveChanges')),
        });
    }

    private reloadSkeleton(): void {
        const slug = this.courseStore.slug();
        if (slug) this.courseStore.load(slug, true);
    }

    private syncWithSkeleton(course: CourseSkeleton): void {
        if (course.id !== this.patchedCourseId) {
            this.patchedCourseId = course.id;
            this.courseForm.reset({
                title: course.title,
                slug: course.slug,
                description: course.description,
                priceRub: coursePriceInput(course.priceMinor ?? 0),
                isPublished: course.isPublished,
            });
        }

        if (course === this.lastSyncedSkeleton) return;
        this.lastSyncedSkeleton = course;

        // B2: включая уроки без секции — раньше они пропадали из админки
        this.lessonStore.setLessons(this.courseStore.lessons());

        // Выбранная секция могла исчезнуть после перезагрузки — откатываемся на «все»
        const selected = this.selectedSectionId();
        if (selected && !course.sections.some((section) => section.id === selected)) {
            this.lessonFilter.set(LESSON_FILTER.ALL);
        }
    }

    private toastError(err: unknown, fallback: string): void {
        this.toastStore.error(getErrorMessage(err, fallback));
    }
}
