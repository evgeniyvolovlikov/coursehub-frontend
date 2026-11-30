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
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';
import { forkJoin } from 'rxjs';

import { CourseApiService } from '@entities/course';
import { UserStore } from '@entities/user';

import {
    CourseListItem,
    CourseModerationAction,
    canAuthorEdit,
    courseStatusOf,
} from '@shared/api/contracts';
import { createLatestRequest, createMutationState } from '@shared/api/request-state';
import { ENVIRONMENT } from '@shared/config/environment.config';
import { FEATURES } from '@shared/config/features.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { LanguageStore, injectTranslate } from '@shared/i18n';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';

@Component({
    selector: 'app-course-catalog-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, TranslocoPipe, ButtonComponent],
    templateUrl: './course-catalog-page.component.html',
    styleUrl: './course-catalog-page.component.scss',
})
export class CourseCatalogPageComponent implements OnInit {
    readonly owned = input(false);
    readonly moderation = input(false);
    readonly library = input(false);

    private readonly api = inject(CourseApiService);
    private readonly request = createLatestRequest();
    private readonly mutation = createMutationState();
    private readonly eligibilityRequest = createLatestRequest();
    private readonly user = inject(UserStore);
    private readonly lang = inject(LanguageStore).lang;
    private readonly environment = inject(ENVIRONMENT);
    private readonly ownedIds = signal<ReadonlySet<string> | null>(null);
    private readonly confirm = inject(ConfirmService);
    protected readonly demoAdmin = computed(
        () => this.environment.demoMode === true && this.owned() && this.user.isAdmin(),
    );
    protected readonly acquired = signal<ReadonlySet<string>>(new Set());
    protected readonly eligibilityFailed = signal(false);
    protected readonly showPurchase = computed(
        () =>
            this.environment.demoPurchase === true &&
            this.user.profile()?.role === 'USER' &&
            !this.owned() &&
            !this.moderation() &&
            !this.library(),
    );
    private readonly destroyRef = inject(DestroyRef);
    private readonly translate = injectTranslate();

    protected readonly routes = RouteBuilder;
    protected readonly canCreate = FEATURES.contentEditor;
    protected readonly courses = signal<CourseListItem[]>([]);
    protected readonly failed = signal(false);
    protected readonly loading = this.request.loading;
    protected readonly mutating = this.mutation.pending;
    protected readonly mutationError = this.mutation.error;
    protected readonly statusOf = courseStatusOf;
    protected readonly canAuthorEdit = canAuthorEdit;

    constructor() {
        effect(() => {
            const userId = this.user.profile()?.userId;
            const enabled = this.showPurchase();
            untracked(() => {
                this.eligibilityRequest.cancel();
                this.ownedIds.set(null);
                this.acquired.set(new Set());
                this.eligibilityFailed.set(false);
                if (enabled && userId) this.loadEligibility();
            });
        });
    }

    protected formatPrice(priceMinor: number): string {
        return new Intl.NumberFormat(this.lang(), {
            style: 'currency',
            currency: 'RUB',
        }).format(priceMinor / 100);
    }

    protected canPurchase(course: CourseListItem): boolean {
        return (
            this.showPurchase() &&
            this.ownedIds()?.has(course.id) === false &&
            !this.acquired().has(course.id) &&
            courseStatusOf(course) === 'PUBLISHED'
        );
    }

    protected loadEligibility(): void {
        if (!this.showPurchase()) return;
        this.eligibilityFailed.set(false);
        this.ownedIds.set(null);
        this.eligibilityRequest.run(
            forkJoin({ owned: this.api.listOwned(), library: this.api.listLibrary() }),
            {
                next: ({ owned, library }) => {
                    this.ownedIds.set(new Set(owned.map((course) => course.id)));
                    this.acquired.set(new Set(library.map((course) => course.id)));
                },
                error: () => this.eligibilityFailed.set(true),
            },
        );
    }

    protected purchase(course: CourseListItem): void {
        if (!this.canPurchase(course) || this.mutating() || this.loading()) return;
        const userId = this.user.profile()?.userId;
        this.mutation
            .track(this.api.demoPurchase(course.id), this.translate('marketplace.purchaseError'))
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    if (this.user.profile()?.userId !== userId) return;
                    this.acquired.update((ids) => new Set([...ids, course.id]));
                },
                error: () => {
                    if (this.user.profile()?.userId === userId) this.loadEligibility();
                },
            });
    }

    ngOnInit(): void {
        this.load();
    }

    protected load(): void {
        this.failed.set(false);
        this.courses.set([]);
        const source$ = this.moderation()
            ? this.api.listPending()
            : this.owned()
              ? this.demoAdmin()
                  ? this.api.listDemoManaged()
                  : this.api.listOwned()
              : this.library()
                ? this.api.listLibrary()
                : this.api.listPublished();
        this.request.run(source$, {
            next: (courses) => this.courses.set(courses),
            error: () => this.failed.set(true),
        });
    }

    protected async deleteDemoCourse(course: CourseListItem): Promise<void> {
        if (!this.demoAdmin() || this.mutating() || this.loading()) return;
        const userId = this.user.profile()?.userId;
        const confirmed = await this.confirm.confirm({
            title: this.translate('marketplace.deleteCourseTitle', { title: course.title }),
            message: this.translate('marketplace.deleteCourseMessage'),
            confirmLabel: this.translate('common.actions.delete'),
            tone: 'danger',
        });
        if (
            !confirmed ||
            !this.demoAdmin() ||
            this.user.profile()?.userId !== userId ||
            this.mutating() ||
            this.loading()
        ) {
            return;
        }

        this.mutation
            .track(
                this.api.deleteCourse(course.id),
                this.translate('marketplace.deleteCourseError'),
            )
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({ next: () => this.load(), error: () => undefined });
    }

    protected moderate(course: CourseListItem, action: CourseModerationAction): void {
        if (this.mutating() || this.loading()) return;
        const status = courseStatusOf(course);
        const allowed = this.moderation()
            ? status === 'PENDING_REVIEW' && (action === 'APPROVE' || action === 'REJECT')
            : this.owned() &&
              ((action === 'SUBMIT' && canAuthorEdit(course)) ||
                  (action === 'WITHDRAW' && status === 'PENDING_REVIEW'));
        if (!allowed) return;

        this.mutation
            .track(
                this.api.moderateCourse(course.id, action),
                this.translate('marketplace.moderationError'),
            )
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => this.load(),
                error: () => this.load(),
            });
    }
}
