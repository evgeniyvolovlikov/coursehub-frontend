import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    effect,
    inject,
    input,
    model,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LeaveReviewComponent } from '@features/leave-review';

import { ReviewItemComponent, ReviewStore, ReviewSummaryComponent } from '@entities/review';
import { UserStore } from '@entities/user';

import { getErrorMessage } from '@shared/api/api-error';
import { CourseReview } from '@shared/api/contracts';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';
import { ModalComponent } from '@shared/ui/modal';
import { ToastStore } from '@shared/ui/toast';

/**
 * «Отзывы о курсе» на странице курса (модалка): сводка с фильтром по звёздам,
 * «Оставить отзыв» и лента. Здесь же админ скрывает и возвращает отзывы.
 * Лендинг видят только гости, поэтому писать и модерировать — здесь.
 * Данные грузятся при открытии: после чужих отзывов и своего прогресса — свежие.
 */
@Component({
    selector: 'app-course-reviews',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        TranslocoPipe,
        ModalComponent,
        ButtonComponent,
        ReviewSummaryComponent,
        ReviewItemComponent,
        LeaveReviewComponent,
    ],
    providers: [ReviewStore],
    templateUrl: './course-reviews.component.html',
    styleUrl: './course-reviews.component.scss',
})
export class CourseReviewsComponent {
    protected readonly store = inject(ReviewStore);
    private readonly userStore = inject(UserStore);
    private readonly toastStore = inject(ToastStore);
    private readonly confirmService = inject(ConfirmService);
    private readonly transloco = inject(TranslocoService);
    private readonly destroyRef = inject(DestroyRef);

    readonly courseSlug = input.required<string>();
    readonly isOpen = model<boolean>(false);

    constructor() {
        // При открытии, смене курса и входе/выходе — сводка, «могу ли я» и лента заново
        effect(() => {
            const open = this.isOpen();
            const slug = this.courseSlug();
            this.userStore.isAuthenticated();
            untracked(() => {
                if (open) this.store.load(slug);
            });
        });
    }

    protected retry(): void {
        this.store.load(this.courseSlug());
    }

    protected async moderate(review: CourseReview, hidden: boolean): Promise<void> {
        if (hidden) {
            const confirmed = await this.confirmService.confirm({
                title: this.transloco.translate('reviews.confirmHide.title'),
                message: this.transloco.translate('reviews.confirmHide.message'),
                confirmLabel: this.transloco.translate('reviews.confirmHide.confirm'),
                tone: 'danger',
            });
            if (!confirmed) return;
        }
        this.store
            .moderate(review.id, hidden)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () =>
                    this.toastStore.success(
                        this.transloco.translate(
                            hidden ? 'reviews.toast.hidden' : 'reviews.toast.restored',
                        ),
                    ),
                error: (err: unknown) =>
                    this.toastStore.error(
                        getErrorMessage(err, this.transloco.translate('reviews.toast.error')),
                    ),
            });
    }
}
