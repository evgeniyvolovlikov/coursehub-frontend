import { Location } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    effect,
    inject,
    input,
    signal,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';
import { Observable, catchError, map, of, startWith, switchMap } from 'rxjs';

import { ArticleDetailStore, ArticleStore } from '@entities/article';
import { CourseApiService, CourseDataStore } from '@entities/course';
import { CurriculumApiService, formatLessonNumbers } from '@entities/curriculum';
import { NavigationStore } from '@entities/navigation';

import { getErrorMessage } from '@shared/api/api-error';
import { Article, ArticleDetail, CourseListItem } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { injectDemoMode } from '@shared/config/environment.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { SelectComponent } from '@shared/ui/select';
import { ToastStore } from '@shared/ui/toast';
import { revealInvalid } from '@shared/utils/lib/reveal-invalid';
import { UnsavedChangesAware, warnBeforeUnload } from '@shared/utils/lib/unsaved-changes';

import { lessonNumbersOf } from '../model/article-code.form';
import { createInitialArticleForm, populateArticleBlocks } from '../model/article-form.factory';
import { resolveArticleLessons } from '../model/article-lessons.preview';
import { toArticlePayload } from '../model/article-payload.mapper';
import { ArticleFormComponent } from './article-creation/article-form.component';

const sameIds = (a: readonly string[], b: readonly string[]): boolean =>
    a.length === b.length && a.every((id) => b.includes(id));

interface SaveResult {
    article: Article;
    /** false — статья сохранена, а уроки нет: форма остаётся «грязной» */
    lessonsSaved: boolean;
}

/**
 * Фича «Создание/редактирование статьи».
 * Деталь — собственный ArticleDetailStore (изоляция от справочника), мутации — ArticleStore.
 *
 * Уроки статьи: номера из формы переводятся в id уроков по скелету курса (CourseDataStore)
 * и сохраняются вторым запросом PUT /articles/:id/lessons — только если набор изменился.
 * Модуль статьи не выбирается: его вычисляет сервер по урокам и возвращает в ответе.
 */
@Component({
    selector: 'app-manage-article',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ArticleFormComponent,
        ReactiveFormsModule,
        SelectComponent,
        ButtonComponent,
        TranslocoPipe,
    ],
    providers: [ArticleDetailStore, CourseDataStore],
    template: `
        @if (hasMultipleCourses()) {
            <p role="alert">{{ 'marketplace.articleMultipleCourses' | transloco }}</p>
        } @else if (linkedCourse(); as slug) {
            <p>{{ 'marketplace.selectCourse' | transloco }}: {{ slug }}</p>
        } @else if (catalogFailed()) {
            <p role="alert">{{ 'marketplace.error' | transloco }}</p>
            <button
                app-button
                type="button"
                variant="outline"
                (click)="loadCatalog()"
            >
                {{ 'marketplace.retry' | transloco }}
            </button>
        } @else if (catalogLoading()) {
            <p role="status">{{ 'marketplace.loading' | transloco }}</p>
        } @else {
            <app-select
                [formControl]="courseControl"
                [label]="'marketplace.selectCourse' | transloco"
                [placeholder]="'marketplace.selectCourse' | transloco"
                [options]="courseOptions()"
            />
        }
        <app-article-form
            [form]="articleForm"
            [isEditMode]="isEditMode()"
            [isSubmitting]="isSubmitting() || hasMultipleCourses() || courseStore.loading()"
            [navigationTree]="navigationTree()"
            [lessonsPreview]="lessonsResolution().items"
            [isCourseLoading]="courseStore.loading()"
            (save)="handleSave()"
            (cancel)="handleCancel()"
        />
    `,
})
export class ManageArticleComponent implements UnsavedChangesAware {
    private readonly translate = injectTranslate();
    /** Подставляется через withComponentInputBinding из :articleId / :id */
    readonly articleId = input<string | null>(null);

    private readonly fb = inject(NonNullableFormBuilder);
    private readonly router = inject(Router);
    private readonly location = inject(Location);
    private readonly destroyRef = inject(DestroyRef);
    private readonly articleStore = inject(ArticleStore);
    private readonly detailStore = inject(ArticleDetailStore);
    private readonly navigationStore = inject(NavigationStore);
    private readonly curriculumApi = inject(CurriculumApiService);
    private readonly toastStore = inject(ToastStore);
    protected readonly courseStore = inject(CourseDataStore);
    private readonly courseApi = inject(CourseApiService);
    private readonly demoMode = injectDemoMode();
    private readonly catalogRequest = createLatestRequest();
    private readonly courses = signal<CourseListItem[]>([]);
    protected readonly catalogFailed = signal(false);
    protected readonly catalogLoading = this.catalogRequest.loading;
    protected readonly courseControl = new FormControl<string | null>(null);
    private readonly selectedCourse = toSignal(this.courseControl.valueChanges, {
        initialValue: null,
    });
    protected readonly courseOptions = computed(() =>
        this.courses().map((course) => ({ value: course.slug, label: course.title })),
    );
    private readonly linkedCourses = computed(() => [
        ...new Set(this.detailStore.article()?.lessons.map((lesson) => lesson.courseSlug) ?? []),
    ]);
    protected readonly hasMultipleCourses = computed(() => this.linkedCourses().length > 1);
    protected readonly linkedCourse = computed(() => this.linkedCourses()[0] ?? null);
    private readonly courseSlug = computed(() => this.linkedCourse() ?? this.selectedCourse());

    protected readonly articleForm = createInitialArticleForm(this.fb);
    protected readonly isSubmitting = this.articleStore.isMutating;
    protected readonly navigationTree = this.navigationStore.tree;
    readonly isEditMode = computed(() => !!this.articleId());

    private readonly codeValue = toSignal(
        this.articleForm.controls.code.valueChanges.pipe(
            startWith(null),
            map(() => this.articleForm.controls.code.getRawValue()),
        ),
        { initialValue: this.articleForm.controls.code.getRawValue() },
    );

    /** Номера уроков из формы → уроки курса с модулями (из скелета, т. е. от сервера) */
    protected readonly lessonsResolution = computed(() =>
        resolveArticleLessons(
            lessonNumbersOf(this.codeValue()),
            this.courseStore.course()?.slug === this.courseSlug()
                ? this.courseStore.course()
                : null,
        ),
    );

    constructor() {
        warnBeforeUnload(() => this.hasUnsavedChanges());
        this.navigationStore.load();
        this.loadCatalog();

        effect(() => {
            const id = this.articleId();
            untracked(() => (id ? this.detailStore.load(id) : this.detailStore.clear()));
        });

        // Связанные уроки определяют курс; для новой статьи его выбирает администратор.
        effect(() => {
            const slug = this.courseSlug();
            untracked(() => (slug ? this.courseStore.load(slug) : this.courseStore.clearCourse()));
        });

        // Деталь пришла — наполняем форму, но не затираем несохранённые правки
        effect(() => {
            const article = this.detailStore.article();
            if (!article || article.id !== this.articleId()) return;
            untracked(() => {
                if (!this.articleForm.dirty) this.patchForm(article);
            });
        });

        // Ошибка загрузки — только СВОЯ (раньше ловились ошибки справочника)
        effect(() => {
            const error = this.detailStore.error();
            if (error) untracked(() => this.toastStore.error(error));
        });
    }

    protected loadCatalog(): void {
        this.catalogFailed.set(false);
        this.catalogRequest.run(
            this.demoMode ? this.courseApi.listDemoManaged() : this.courseApi.listPublished(),
            {
                next: (courses) => this.courses.set(courses),
                error: () => this.catalogFailed.set(true),
            },
        );
    }

    hasUnsavedChanges(): boolean {
        return this.articleForm.dirty || this.courseControl.dirty;
    }

    protected handleCancel(): void {
        this.location.back();
    }

    protected handleSave(): void {
        const id = this.articleId();
        if (id && this.detailStore.article()?.id !== id) return;
        if (this.hasMultipleCourses() || this.courseStore.loading() || this.isSubmitting()) return;
        if (this.articleForm.invalid) {
            revealInvalid(this.articleForm);
            return;
        }

        const { missing, lessonIds } = this.lessonsResolution();
        if (missing.length > 0) {
            this.toastStore.error(
                this.translate('articleForm.toast.missingLessons', {
                    lessons: formatLessonNumbers(missing),
                }),
            );
            return;
        }

        const payload = toArticlePayload(this.articleForm);
        const save$ = id
            ? this.articleStore.updateArticle(id, payload)
            : this.articleStore.createArticle(payload);

        save$
            .pipe(
                switchMap((article) => this.syncLessons(article, lessonIds)),
                takeUntilDestroyed(this.destroyRef),
            )
            .subscribe({
                next: ({ article, lessonsSaved }) => {
                    if (lessonsSaved) {
                        this.articleForm.markAsPristine();
                        this.courseControl.markAsPristine();
                    }
                    this.navigationStore.refresh(); // статья могла сменить категорию/статус
                    this.toastStore.success(
                        this.translate(
                            id ? 'articleForm.toast.updated' : 'articleForm.toast.created',
                        ),
                    );

                    // После создания — на страницу редактирования: повторный «Сохранить» не создаст
                    // дубль (в том числе если не сохранились уроки — их отправит следующий «Сохранить»)
                    if (!id) void this.router.navigateByUrl(RouteBuilder.ARTICLE_EDIT(article.id));
                },
                error: (err: unknown) =>
                    this.toastStore.error(
                        getErrorMessage(err, this.translate('articleForm.toast.saveError')),
                    ),
            });
    }

    /**
     * Второй шаг сохранения: уроки статьи. Статья уже сохранена, поэтому при ошибке здесь
     * сообщаем именно про уроки — повторное «Сохранить» отправит только их.
     */
    private syncLessons(article: Article, lessonIds: string[]): Observable<SaveResult> {
        this.detailStore.set(article);

        const current = this.detailStore.article()?.lessons.map((lesson) => lesson.id) ?? [];
        if (sameIds(current, lessonIds)) return of({ article, lessonsSaved: true });

        return this.curriculumApi.setArticleLessons(article.id, { lessonIds }).pipe(
            map((curriculum): SaveResult => {
                this.detailStore.setCurriculum(article.id, curriculum);
                return { article, lessonsSaved: true };
            }),
            catchError((err: unknown) => {
                this.toastStore.error(
                    getErrorMessage(err, this.translate('articleForm.toast.lessonsError')),
                );
                return of({ article, lessonsSaved: false });
            }),
        );
    }

    private patchForm(article: ArticleDetail): void {
        this.articleForm.patchValue({
            title: article.title,
            slug: article.slug,
            categoryId: article.categoryId,
            status: article.status,
            level: article.level,
            leadText: article.leadText,
            description: article.description,
            problemId: article.problemId,
            readingTimeMinutes: article.readingTimeMinutes,
            coverImage: {
                url: article.coverImage?.url ?? '',
                alt: article.coverImage?.alt ?? '',
                caption: article.coverImage?.caption ?? null,
            },
            tags: article.tags,
            seo: { description: article.seo.description, keywords: article.seo.keywords },
            code: {
                kind: article.kind,
                kindNumber: article.kindNumber === null ? '' : String(article.kindNumber),
                priority: article.priority,
                lessons: formatLessonNumbers(article.lessons.map((lesson) => lesson.number)),
            },
        });

        populateArticleBlocks(this.fb, this.articleForm.controls.blocks, article.blocks);
        this.articleForm.markAsPristine();
    }
}
