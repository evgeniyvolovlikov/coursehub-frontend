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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { ReviewItemComponent, ReviewStore, StarInputComponent } from '@entities/review';
import { UserStore } from '@entities/user';

import { getErrorMessage } from '@shared/api/api-error';
import { REVIEW_BODY_MAX_LENGTH, ReviewRating } from '@shared/api/contracts';
import { injectDemoMode } from '@shared/config/environment.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { ConfirmService } from '@shared/services/confirm.service';
import { ButtonComponent } from '@shared/ui/button';
import { CheckboxComponent } from '@shared/ui/checkbox';
import { TextareaComponent } from '@shared/ui/textarea';
import { ToastStore } from '@shared/ui/toast';

/**
 * Фича «Оставить отзыв»: состояние «могу ли я» приходит с сервера (summary.me) —
 *  - гость → «Войдите»;
 *  - мало уроков → прогресс «4 из 10» и ссылка на курс;
 *  - админ → пояснение, без формы;
 *  - можно → форма (звёзды + текст); свой отзыв — карточка с «Изменить»/«Удалить».
 * ReviewStore — от блока отзывов (родителя): лента и сводка обновляются после сохранения.
 */
@Component({
    selector: 'app-leave-review',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        RouterLink,
        TranslocoPipe,
        StarInputComponent,
        ReviewItemComponent,
        TextareaComponent,
        ButtonComponent,
        CheckboxComponent,
    ],
    templateUrl: './leave-review.component.html',
    styleUrl: './leave-review.component.scss',
})
export class LeaveReviewComponent {
    protected readonly store = inject(ReviewStore);
    private readonly userStore = inject(UserStore);
    private readonly toastStore = inject(ToastStore);
    private readonly confirmService = inject(ConfirmService);
    private readonly transloco = inject(TranslocoService);
    private readonly destroyRef = inject(DestroyRef);

    protected readonly demoMode = injectDemoMode();
    protected readonly isAuthenticated = this.userStore.isAuthenticated;
    protected readonly me = this.store.me;
    protected readonly courseLink = this.demoMode
        ? RouteBuilder.COURSE_CATALOG()
        : RouteBuilder.DEFAULT_COURSE();
    protected readonly maxLength = REVIEW_BODY_MAX_LENGTH;

    /** Правим свой отзыв (форма вместо карточки) */
    protected readonly isEditing = signal(false);

    protected readonly form = new FormGroup({
        rating: new FormControl<ReviewRating | null>(null, Validators.required),
        body: new FormControl('', { nonNullable: true }),
        /** Согласие на распространение (ст. 10.1 152-ФЗ): имя и аватар публикуются с отзывом */
        publication: new FormControl(false, {
            nonNullable: true,
            validators: this.demoMode ? [] : Validators.requiredTrue,
        }),
    });
    private readonly publicationValue = toSignal(this.form.controls.publication.valueChanges, {
        initialValue: false,
    });
    protected readonly publicationLink = RouteBuilder.LEGAL('publication');

    private readonly bodyValue = toSignal(this.form.controls.body.valueChanges, {
        initialValue: '',
    });
    private readonly ratingValue = toSignal(this.form.controls.rating.valueChanges, {
        initialValue: null,
    });

    protected readonly bodyLength = computed(() => this.bodyValue().trim().length);
    protected readonly isTooLong = computed(() => this.bodyLength() > REVIEW_BODY_MAX_LENGTH);
    protected readonly canSubmit = computed(
        () =>
            this.ratingValue() !== null &&
            (this.demoMode || this.publicationValue()) &&
            !this.isTooLong() &&
            !this.store.isSaving(),
    );
    protected readonly showForm = computed(() => {
        const me = this.me();
        return !!me?.canReview && (!me.review || this.isEditing());
    });

    constructor() {
        // Форма правки начинается с текущего отзыва
        effect(() => {
            const review = this.me()?.review ?? null;
            const editing = this.isEditing();
            untracked(() => {
                if (editing && review) {
                    this.form.reset({
                        rating: review.rating,
                        body: review.body ?? '',
                        publication: false,
                    });
                }
            });
        });
    }

    protected openAuth(): void {
        this.userStore.openAuthModal();
    }

    protected startEdit(): void {
        this.isEditing.set(true);
    }

    protected cancelEdit(): void {
        this.isEditing.set(false);
    }

    protected submit(): void {
        const rating = this.form.controls.rating.value;
        if (rating === null || !this.canSubmit()) {
            this.form.markAllAsTouched();
            return;
        }
        const isUpdate = !!this.me()?.review;
        const request$ = this.store.save({ rating, body: this.form.controls.body.value.trim() });
        if (!request$) return;

        request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => {
                this.isEditing.set(false);
                this.form.reset({ rating: null, body: '', publication: false });
                this.toastStore.success(
                    this.transloco.translate(
                        isUpdate ? 'reviews.toast.updated' : 'reviews.toast.saved',
                    ),
                );
            },
            error: (err: unknown) =>
                this.toastStore.error(
                    getErrorMessage(err, this.transloco.translate('reviews.toast.error')),
                ),
        });
    }

    protected async remove(): Promise<void> {
        const confirmed = await this.confirmService.confirm({
            title: this.transloco.translate('reviews.confirmDelete.title'),
            message: this.transloco.translate('reviews.confirmDelete.message'),
            confirmLabel: this.transloco.translate('reviews.confirmDelete.confirm'),
            tone: 'danger',
        });
        if (!confirmed) return;
        this.store
            .deleteMine()
            ?.pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () =>
                    this.toastStore.success(this.transloco.translate('reviews.toast.deleted')),
                error: (err: unknown) =>
                    this.toastStore.error(
                        getErrorMessage(err, this.transloco.translate('reviews.toast.error')),
                    ),
            });
    }
}
