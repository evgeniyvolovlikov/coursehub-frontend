import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    effect,
    inject,
    signal,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { ArticleStore, ArticleViewComponent } from '@entities/article';
import {
    ReferenceArticleListComponent,
    ReferenceFilter,
    ReferenceFilterBarComponent,
    ReferenceScope,
    fromReferenceQueryParams,
    toReferenceQueryParams,
} from '@entities/curriculum';
import { EngagementBarComponent } from '@entities/engagement';
import { ArticleNavigationComponent, NavigationStore } from '@entities/navigation';
import { UserStore } from '@entities/user';

import { getErrorMessage } from '@shared/api/api-error';
import { ArticleLessonRef } from '@shared/api/contracts';
import { FEATURES } from '@shared/config/features.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { DragDockDirective } from '@shared/ui/drag-dock';
import { DrawerComponent } from '@shared/ui/drawer';
import { IconComponent } from '@shared/ui/icon';
import { ModalComponent } from '@shared/ui/modal';
import { ToastStore } from '@shared/ui/toast';

import { ReferenceDockStore } from '../model/reference-dock.store';
import { ReferenceStore } from '../model/reference.store';

const WIDER_SCOPE_KEY: Readonly<Record<ReferenceScope, string>> = {
    lesson: 'reference.drawer.searchIn.lesson',
    module: 'reference.drawer.searchIn.module',
    course: 'reference.drawer.searchIn.course',
};

/**
 * Виджет «Справочник»: FAB-кнопка + drawer с двумя панелями (список → статья).
 *
 * На странице курса список — фильтр по каталогу статей курса: область (урок / модуль /
 * весь курс), типы Гл/Шп/Ал/Зд и поиск. Фильтр хранится в адресе страницы (?ref=…),
 * поэтому переживает перезагрузку и им можно поделиться. Статьи без кода — в дереве
 * «Все статьи» (ссылка под фильтром); вне страницы курса виден только он.
 *
 * Кнопку можно перетащить по экрану (DragDockDirective): она прилипает к левому или
 * правому краю, и панель выезжает с той же стороны. Выбор — в ReferenceDockStore.
 */
@Component({
    selector: 'app-articles-drawer-sidebar',
    standalone: true,
    templateUrl: './articles-drawer-sidebar.component.html',
    styleUrl: './articles-drawer-sidebar.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        IconComponent,
        DrawerComponent,
        ButtonComponent,
        ArticleNavigationComponent,
        ArticleViewComponent,
        ReferenceFilterBarComponent,
        ReferenceArticleListComponent,
        EngagementBarComponent,
        ModalComponent,
        DragDockDirective,
        TranslocoPipe,
    ],
    providers: [ReferenceStore, ReferenceDockStore],
})
export class ArticlesDrawerSidebarComponent {
    private readonly translate = injectTranslate();
    private readonly destroyRef = inject(DestroyRef);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly articleStore = inject(ArticleStore);
    private readonly navigationStore = inject(NavigationStore);
    private readonly userStore = inject(UserStore);
    private readonly toastStore = inject(ToastStore);
    protected readonly store = inject(ReferenceStore);
    /** Сторона кнопки и панели: перетаскивание кнопки к краю экрана */
    protected readonly dock = inject(ReferenceDockStore);

    protected readonly isArticlesOpen = signal<boolean>(false);
    protected readonly selectedArticleId = signal<string | null>(null);
    protected readonly deleteTargetId = signal<string | null>(null);
    /** Дерево навигации вместо фильтра: статьи без кода, вне программы курса */
    protected readonly showTree = signal(false);

    protected readonly isAdmin = this.userStore.isAdmin;
    /** Управление статьями в навигации — только при включённых редакторах */
    protected readonly canEditContent = computed(() => FEATURES.contentEditor && this.isAdmin());
    protected readonly isAuthenticated = this.userStore.isAuthenticated;
    protected readonly isDeleting = this.articleStore.isMutating;

    protected readonly isFilterMode = computed(
        () => this.store.hasCourseContext() && !this.showTree(),
    );

    protected readonly widerLabel = computed(() => {
        const scope = this.store.widerScope();
        return scope ? this.translate(WIDER_SCOPE_KEY[scope]) : null;
    });

    constructor() {
        // Фильтр из адреса: ссылка ?ref=module&kinds=zd открывает справочник сразу с ним
        const fromUrl = fromReferenceQueryParams((name) =>
            this.route.snapshot.queryParamMap.get(name),
        );
        if (fromUrl) {
            this.store.setFilter(fromUrl);
            this.isArticlesOpen.set(true);
        }

        effect(() => {
            const open = this.isArticlesOpen();
            untracked(() => this.store.setActive(open));
        });

        // Обратно в адрес: открыт — фильтр, закрыт — параметры убираются
        effect(() => {
            const open = this.isArticlesOpen();
            const filter = this.store.filter();
            const hasCourse = this.store.hasCourseContext();
            untracked(() => {
                if (hasCourse) this.syncUrl(open ? filter : null);
            });
        });
    }

    protected openAuth(): void {
        this.userStore.openAuthModal();
    }

    /** Открыть справочник сразу на статье: из программы курса и т. п. */
    openArticle(id: string): void {
        this.selectedArticleId.set(id);
        this.isArticlesOpen.set(true);
    }

    protected toggleArticlesOpen(): void {
        this.isArticlesOpen.update((open) => {
            if (!open) {
                this.selectedArticleId.set(null);
            }
            return !open;
        });
    }

    protected onFilterChange(filter: ReferenceFilter): void {
        this.store.setFilter(filter);
    }

    protected widenScope(): void {
        const scope = this.store.widerScope();
        if (scope) this.store.setFilter({ ...this.store.filter(), scope });
    }

    protected onArticleSelected(id: string): void {
        this.selectedArticleId.set(id);
    }

    protected backToNavigation(): void {
        this.selectedArticleId.set(null);
    }

    protected onLessonNumberSelected(lessonNumber: number): void {
        if (this.store.selectLessonByNumber(lessonNumber)) {
            this.isArticlesOpen.set(false);
        } else {
            this.toastStore.error(
                this.translate('reference.drawer.lessonNotPublished', { number: lessonNumber }),
            );
        }
    }

    protected onArticleLessonSelected(lesson: ArticleLessonRef): void {
        if (this.store.selectLesson(lesson)) {
            this.isArticlesOpen.set(false);
            return;
        }
        // Урок другого курса: открываем тот курс, панель закрываем после перехода. Закрытие
        // убирает фильтр из адреса своей навигацией — раньше перехода она отменила бы его
        void this.router
            .navigateByUrl(RouteBuilder.COURSE_DETAILS(lesson.courseSlug))
            .then(() => this.isArticlesOpen.set(false));
    }

    /**
     * Редактор статьи — другая страница, панель уходит вместе с курсом. Закрывать её
     * заранее нельзя: синхронизация адреса (syncUrl) запускала свою навигацию и отменяла
     * переход — с первого нажатия панель просто закрывалась.
     */
    protected onEditArticle(id: string): void {
        void this.router.navigateByUrl(RouteBuilder.ARTICLE_EDIT(id));
    }

    protected requestDeleteArticle(id: string): void {
        this.deleteTargetId.set(id);
    }

    protected cancelDelete(): void {
        this.deleteTargetId.set(null);
    }

    protected confirmDelete(): void {
        const id = this.deleteTargetId();
        if (!id) return;

        this.articleStore
            .deleteArticle(id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.toastStore.success(this.translate('reference.drawer.delete.done'));
                    this.deleteTargetId.set(null);

                    if (this.selectedArticleId() === id) {
                        this.selectedArticleId.set(null);
                    }

                    this.navigationStore.refresh();
                    this.store.refresh();
                },
                error: (err: unknown) => {
                    this.toastStore.error(
                        getErrorMessage(err, this.translate('reference.drawer.delete.error')),
                    );
                    this.deleteTargetId.set(null);
                },
            });
    }

    /** replaceUrl: фильтр не засоряет историю «Назад»; без изменений — без навигации */
    private syncUrl(filter: ReferenceFilter | null): void {
        const params = toReferenceQueryParams(filter);
        const current = this.route.snapshot.queryParamMap;
        const changed = Object.entries(params).some(
            ([key, value]) => (current.get(key) ?? null) !== value,
        );
        if (!changed) return;

        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: params,
            queryParamsHandling: 'merge',
            replaceUrl: true,
        });
    }
}
