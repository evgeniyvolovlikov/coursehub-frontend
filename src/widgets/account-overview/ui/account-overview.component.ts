import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    signal,
    untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { UpdateUsernameCardComponent } from '@features/update-username';

import { CertificateListComponent, MyCertificatesStore } from '@entities/certificate';
import {
    CourseApiService,
    CourseProgressCardComponent,
    CourseProgressStore,
} from '@entities/course';
import { LikedListComponent, MyLikesStore } from '@entities/engagement';
import { PlaybackApiService } from '@entities/playback';
import { UserStore } from '@entities/user';

import { CourseListItem, CourseResume } from '@shared/api/contracts';
import { createLatestRequest } from '@shared/api/request-state';
import { DEMO_PRIMARY_COURSE_ID } from '@shared/config/demo-template.config';
import { injectDemoMode } from '@shared/config/environment.config';
import { FEATURES } from '@shared/config/features.config';
import { COURSE_PAGE_QUERY, RouteBuilder } from '@shared/config/routes.config';
import { LanguageStore } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { SelectComponent } from '@shared/ui/select';

@Component({
    selector: 'app-account-overview',
    standalone: true,
    imports: [
        UpdateUsernameCardComponent,
        CourseProgressCardComponent,
        CertificateListComponent,
        LikedListComponent,
        TranslocoPipe,
        ReactiveFormsModule,
        SelectComponent,
        ButtonComponent,
    ],
    templateUrl: './account-overview.component.html',
    styleUrl: './account-overview.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [CourseProgressStore, MyCertificatesStore, MyLikesStore],
})
export class AccountOverviewComponent {
    protected readonly demoMode = injectDemoMode();
    private readonly courseApi = inject(CourseApiService);
    private readonly catalogRequest = createLatestRequest();
    private readonly courses = signal<CourseListItem[]>([]);
    protected readonly catalogFailed = signal(false);
    protected readonly catalogLoading = this.catalogRequest.loading;
    protected readonly courseControl = new FormControl<string | null>(null);
    protected readonly courseSlug = toSignal(this.courseControl.valueChanges, {
        initialValue: null,
    });
    protected readonly courseOptions = computed(() =>
        this.courses().map((course) => ({ value: course.slug, label: course.title })),
    );
    private readonly progressStore = inject(CourseProgressStore);
    private readonly certificatesStore = inject(MyCertificatesStore);
    private readonly likesStore = inject(MyLikesStore);
    private readonly userStore = inject(UserStore);
    private readonly playbackApi = inject(PlaybackApiService);
    private readonly transloco = inject(TranslocoService);
    private readonly lang = inject(LanguageStore).lang;

    private readonly resumeRequest = createLatestRequest();
    private readonly resume = signal<CourseResume | null>(null);

    /** Урок, на котором остановились: «Продолжить» ведёт прямо в него */
    private readonly continueLesson = computed(() => {
        const resume = this.resume();
        return resume?.lesson && (resume.state === 'IN_PROGRESS' || resume.state === 'NEXT_LESSON')
            ? resume.lesson
            : null;
    });

    protected readonly continueQuery = computed(() => {
        const lesson = this.continueLesson();
        return lesson ? { [COURSE_PAGE_QUERY.LESSON]: lesson.id } : null;
    });

    protected readonly continueHint = computed(() => {
        const lesson = this.continueLesson();
        this.lang();
        return lesson
            ? this.transloco.translate('playback.cardHint', {
                  number: lesson.sequenceOrder,
                  title: lesson.title,
              })
            : null;
    });

    protected readonly progress = computed(() => {
        const progress = this.progressStore.progress();
        return progress?.courseSlug === this.courseSlug() ? progress : null;
    });
    protected readonly loading = this.progressStore.loading;
    protected readonly error = this.progressStore.error;

    protected readonly certificates = this.certificatesStore.items;
    protected readonly certificatesLoading = this.certificatesStore.loading;
    protected readonly certificatesError = this.certificatesStore.error;
    /**
     * Админ сертификатов не получает — карточка ему ни к чему. На старте сертификаты
     * выключены (FEATURES.certificates): ни карточки, ни запроса GET /certificates/me
     */
    protected readonly showCertificates = computed(
        () => FEATURES.certificates && !this.userStore.isAdmin(),
    );

    protected readonly likes = this.likesStore.likes;
    protected readonly likesLoading = this.likesStore.loading;
    protected readonly likesError = this.likesStore.error;
    /** Админ не ставит отметки «нравится» (сервер их не пишет) — блок ему пустой всегда */
    protected readonly showLikes = computed(() => !this.userStore.isAdmin());

    protected readonly coursePath = computed(() => {
        const slug = this.courseSlug();
        return slug
            ? RouteBuilder.COURSE_DETAILS(slug)
            : this.demoMode
              ? RouteBuilder.HOME()
              : RouteBuilder.COURSE_CATALOG();
    });

    constructor() {
        this.loadCatalog();
        effect(() => {
            const slug = this.courseSlug();
            untracked(() => {
                this.progressStore.clear();
                this.resumeRequest.cancel();
                this.resume.set(null);
                if (!slug) return;

                this.progressStore.load(slug);
                this.resumeRequest.run(this.playbackApi.resume(slug), {
                    next: (resume) => this.resume.set(resume),
                    // Без «где остановились» ссылка ведёт на курс, как раньше
                    error: () => this.resume.set(null),
                });
            });
        });

        // Кабинет открыт только вошедшим (authGuard); админу список не нужен
        effect(() => {
            if (this.showCertificates()) untracked(() => this.certificatesStore.load());
        });

        effect(() => {
            if (this.showLikes()) untracked(() => this.likesStore.load());
        });
    }

    protected loadCatalog(): void {
        this.catalogFailed.set(false);
        this.catalogRequest.run(this.courseApi.listPublished(), {
            next: (courses) => {
                if (!this.demoMode) {
                    this.courses.set(courses);
                    return;
                }
                const primary = courses.find((course) => course.id === DEMO_PRIMARY_COURSE_ID);
                this.courses.set(primary ? [primary] : []);
                this.courseControl.setValue(primary?.slug ?? null);
            },
            error: () => this.catalogFailed.set(true),
        });
    }
}
