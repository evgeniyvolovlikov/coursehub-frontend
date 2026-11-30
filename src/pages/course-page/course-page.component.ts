import { isPlatformBrowser } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DOCUMENT,
    PLATFORM_ID,
    computed,
    effect,
    inject,
    input,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { ArticlesDrawerSidebarComponent } from '@widgets/articles-drawer-sidebar';
import { CourseLessonContentComponent, LessonContentStore } from '@widgets/course-lesson-content';
import { CourseReviewsComponent } from '@widgets/course-reviews';
import { CourseSidebarContentComponent, CourseSidebarStore } from '@widgets/course-sidebar-content';
import { CourseSyllabusOverviewComponent } from '@widgets/course-syllabus-overview';

import { ClaimCertificateComponent } from '@features/claim-certificate';
import { LessonCommentFocus } from '@features/lesson-comments';

import { CourseDataStore } from '@entities/course';
import { PlaybackApiService } from '@entities/playback';
import { UserStore } from '@entities/user';

import { ApiPaths } from '@shared/api/api.paths';
import { CourseResume, canAuthorEdit } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { FEATURES } from '@shared/config/features.config';
import { COURSE_PAGE_QUERY, RouteBuilder } from '@shared/config/routes.config';
import { LanguageStore } from '@shared/i18n';
import { SidebarLayoutComponent } from '@shared/layouts/sidebar-layout';
import { SeoService, courseJsonLd } from '@shared/lib/seo';
import { ButtonComponent } from '@shared/ui/button';
import { DrawerComponent } from '@shared/ui/drawer';
import { IconComponent } from '@shared/ui/icon';

/** Комментарий, к которому прокрутить, — вместе с уроком, в котором он лежит */
export interface CourseCommentFocus extends LessonCommentFocus {
    lessonId: string;
}

/** Состояния «Продолжить», при которых есть куда вести */
const RESUMABLE: ReadonlySet<CourseResume['state']> = new Set(['IN_PROGRESS', 'NEXT_LESSON']);

/**
 * Страница курса. ?lesson=…&comment=… (переход из уведомления) открывает урок и
 * прокручивает к комментарию, ?article=… — статью в справочнике; параметры применяются один раз и убираются из адреса,
 * чтобы перезагрузка и дальнейший выбор уроков не возвращали к ним.
 *
 * «Продолжить с места»: вошедшему при открытии курса без ссылки на урок сразу
 * открывается последний урок (или следующий за досмотренным). Если потом выбран
 * другой урок, в шапке остаётся кнопка «Продолжить · урок N».
 */
@Component({
    selector: 'app-course-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './course-page.component.html',
    styleUrl: './course-page.component.scss',
    imports: [
        SidebarLayoutComponent,
        CourseSidebarContentComponent,
        CourseLessonContentComponent,
        IconComponent,
        DrawerComponent,
        ButtonComponent,
        ArticlesDrawerSidebarComponent,
        CourseSyllabusOverviewComponent,
        CourseReviewsComponent,
        ClaimCertificateComponent,
        TranslocoPipe,
    ],
    providers: [CourseDataStore, CourseSidebarStore, LessonContentStore],
})
export class CoursePageComponent {
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly dataStore = inject(CourseDataStore);
    private readonly userStore = inject(UserStore);
    private readonly playbackApi = inject(PlaybackApiService);
    private readonly lessonContent = inject(LessonContentStore);
    private readonly seo = inject(SeoService);
    private readonly transloco = inject(TranslocoService);
    private readonly languageStore = inject(LanguageStore);
    /** Был ли пользователь вошедшим в прошлый раз — чтобы заметить вход/выход */
    private wasAuthenticated: boolean | null = null;
    /**
     * Страница пришла готовой с сервера (первая навигация после SSR): данные в ней —
     * гостевые, даже если в браузере сессия потом восстановится через refresh
     */
    private readonly renderedAsGuest =
        isPlatformBrowser(inject(PLATFORM_ID)) &&
        !this.router.navigated &&
        inject(DOCUMENT).querySelector('[ng-server-context]') !== null;

    readonly isAdmin = this.userStore.isAdmin;
    /** Администратор или автор собственного черновика; окончательная проверка на сервере. */
    readonly canEditContent = computed(() => {
        const course = this.dataStore.course();
        const user = this.userStore.profile();
        return (
            FEATURES.contentEditor &&
            !!course &&
            (this.isAdmin() || (!!user && course.ownerId === user.userId && canAuthorEdit(course)))
        );
    });

    readonly slug = input.required<string>();
    /** Query-параметры (withComponentInputBinding): COURSE_PAGE_QUERY */
    readonly lesson = input<string | undefined>(undefined);
    readonly comment = input<string | undefined>(undefined);
    /** ?article=… — открыть статью в справочнике («Понравилось» в профиле) */
    readonly article = input<string | undefined>(undefined);

    protected readonly commentFocus = signal<CourseCommentFocus | null>(null);
    private focusToken = 0;
    /** Уже применённая ссылка: пока адрес не очищен, скелет может перезагрузиться */
    private appliedLink: string | null = null;
    readonly isMobileMenuOpen = signal(false);
    readonly isOverviewOpen = signal(false);
    readonly isReviewsOpen = signal(false);
    /** Сертификаты и отзывы выключены на старте: ни кнопок, ни запросов к их API */
    protected readonly features = FEATURES;

    private readonly resumeRequest = createLatestRequest();
    private readonly resume = signal<CourseResume | null>(null);
    /** Курс, для которого «последний урок» уже открыт автоматически: только один раз */
    private resumeAppliedFor: string | null = null;

    /** Кнопка «Продолжить»: есть куда вести и это не текущий урок */
    protected readonly continueLesson = computed(() => {
        const resume = this.resume();
        const lesson = resume?.lesson;
        if (!resume || !lesson || !RESUMABLE.has(resume.state)) return null;
        return lesson.id === this.dataStore.activeLessonId() ? null : lesson;
    });

    private readonly referenceDrawer = viewChild.required(ArticlesDrawerSidebarComponent);
    /** Для ссылки на статью: в первом проходе change detection справочника ещё нет */
    private readonly referenceDrawerRef = viewChild(ArticlesDrawerSidebarComponent);
    private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    constructor() {
        effect(() => {
            const slug = this.slug();
            if (slug) {
                this.dataStore.load(slug);
            }
        });

        effect(() => {
            this.dataStore.activeLessonId();
            this.isMobileMenuOpen.set(false);
        });

        // Урок из ссылки — когда скелет курса загружен (до этого выбирать не из чего)
        effect(() => {
            const lessonId = this.lesson();
            const commentId = this.comment();
            const lessons = this.dataStore.lessons();
            if (!lessonId) {
                this.appliedLink = null;
                return;
            }
            const link = `${lessonId}|${commentId ?? ''}`;
            if (lessons.length === 0 || link === this.appliedLink) return;
            this.appliedLink = link;
            untracked(() => this.applyDeepLink(lessonId, commentId ?? null));
        });

        /*
         * Статья из ссылки — в справочнике поверх урока. Только в браузере: открытая
         * панель — состояние интерфейса, а не содержимое страницы для поисковиков.
         * Параметр убирается из адреса, чтобы перезагрузка не открывала статью снова.
         */
        effect(() => {
            const articleId = this.article();
            const drawer = this.referenceDrawerRef();
            if (!articleId || !drawer || !this.isBrowser) return;
            untracked(() => {
                drawer.openArticle(articleId);
                void this.router.navigate([], {
                    relativeTo: this.route,
                    queryParams: { [COURSE_PAGE_QUERY.ARTICLE]: null },
                    queryParamsHandling: 'merge',
                    replaceUrl: true,
                });
            });
        });

        // Мета-теги курса — и для поисковиков (SSR), и для превью ссылок в соцсетях
        effect(() => {
            const course = this.dataStore.course();
            const lessonsCount = this.dataStore.lessons().length;
            if (!course) return;
            untracked(() => {
                const path = RouteBuilder.COURSE_DETAILS(course.slug);
                const image = ApiPaths.OG.COURSE(course.slug);
                this.seo.setPage({
                    title: this.transloco.translate('seo.courseTitle', {
                        title: course.title,
                        count: lessonsCount,
                    }),
                    description: course.description,
                    path,
                    image,
                    jsonLd: courseJsonLd({
                        name: course.title,
                        description: course.description,
                        url: this.seo.absoluteUrl(path),
                        lessonsCount,
                        inLanguage: this.languageStore.lang(),
                        image: this.seo.apiUrl(image),
                    }),
                });
            });
        });

        /**
         * Вход или выход на открытой странице курса: прогресс в скелете и доступ к урокам
         * зависят от пользователя — перечитываем. Важно и для SSR: сервер рендерит гостя,
         * и данные из transfer cache после восстановления сессии в браузере устаревают.
         */
        effect(() => {
            if (!this.userStore.isLoaded()) return;
            const authenticated = this.userStore.isAuthenticated();
            const previous =
                this.wasAuthenticated ?? (this.renderedAsGuest ? false : authenticated);
            this.wasAuthenticated = authenticated;
            if (previous === authenticated) return;
            untracked(() => {
                this.dataStore.load(this.slug(), true);
                this.lessonContent.reload();
            });
        });

        // Куда продолжить: при открытии курса и после каждой смены урока (позиция могла сдвинуться)
        effect(() => {
            const slug = this.slug();
            const ready = this.dataStore.lessons().length > 0;
            const authenticated = this.userStore.isAuthenticated();
            const activeLessonId = this.dataStore.activeLessonId();
            if (!ready || !authenticated) {
                untracked(() => {
                    this.resumeRequest.cancel();
                    this.resume.set(null);
                });
                return;
            }
            untracked(() => this.loadResume(slug, activeLessonId));
        });
    }

    protected openContinue(): void {
        const lesson = this.continueLesson();
        if (lesson) this.dataStore.selectLesson(lesson.id);
    }

    /**
     * Автоматически открываем последний урок один раз на курс — и только если урок
     * не задан ссылкой и пользователь за время запроса не выбрал другой.
     */
    private loadResume(slug: string, activeAtRequest: string | null): void {
        // Урок из ссылки важнее: после очистки адреса автоматический переход не нужен
        if (this.lesson()) this.resumeAppliedFor = slug;
        const autoSelect = this.resumeAppliedFor !== slug;
        this.resumeRequest.run(this.playbackApi.resume(slug), {
            next: (resume) => {
                this.resume.set(resume);
                if (!autoSelect || this.resumeAppliedFor === slug) return;
                this.resumeAppliedFor = slug;
                const target = resume.lesson;
                if (
                    target &&
                    RESUMABLE.has(resume.state) &&
                    this.dataStore.activeLessonId() === activeAtRequest
                ) {
                    this.dataStore.selectLesson(target.id);
                }
            },
            // «Продолжить» — удобство: без него курс открывается как раньше
            error: () => this.resume.set(null),
        });
    }

    protected onEditCourse(): void {
        const currentSlug = this.slug();

        if (!currentSlug) return;

        const targetUrl = RouteBuilder.COURSE_EDIT(currentSlug);
        this.router.navigateByUrl(targetUrl);
    }

    protected openOverview(): void {
        this.isOverviewOpen.set(true);
    }

    protected openReviews(): void {
        this.isReviewsOpen.set(true);
    }

    /** Статья из программы курса открывается в справочнике, не покидая урок */
    protected openArticle(id: string): void {
        this.referenceDrawer().openArticle(id);
    }

    private applyDeepLink(lessonId: string, commentId: string | null): void {
        this.dataStore.selectLesson(lessonId);
        if (commentId) {
            this.focusToken += 1;
            this.commentFocus.set({ lessonId, commentId, token: this.focusToken });
        }
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { [COURSE_PAGE_QUERY.LESSON]: null, [COURSE_PAGE_QUERY.COMMENT]: null },
            queryParamsHandling: 'merge',
            replaceUrl: true,
        });
    }

    protected toggleMobileMenu(): void {
        this.isMobileMenuOpen.update((state) => !state);
    }
}
