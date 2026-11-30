import {
    ChangeDetectionStrategy,
    Component,
    effect,
    inject,
    input,
    output,
    signal,
    untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import {
    CourseSkeletonSection,
    CreateCourseSectionDto,
    SLUG_PATTERN,
    UpdateCourseSectionDto,
} from '@shared/api/contracts';
import { createSubmitTracker } from '@shared/lib/forms/submit-tracker';
import { ButtonComponent } from '@shared/ui/button';
import { InputComponent } from '@shared/ui/input';
import { ModalComponent } from '@shared/ui/modal';

const TITLE_MIN_LENGTH = 2;
const ORDER_INDEX_MIN = 0;

/**
 * Эталон для section-form / category-form / lesson-form-modal: та же схема,
 * автомат «ждём результат» вынесен в createSubmitTracker (было 40 строк копипасты).
 */
@Component({
    selector: 'app-course-section-form-modal',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule, ButtonComponent, InputComponent, ModalComponent, TranslocoPipe],
    templateUrl: './course-section-form.component.html',
    styleUrl: './course-section-form.component.scss',
})
export class CourseSectionFormModalComponent {
    private readonly fb = inject(NonNullableFormBuilder);

    readonly sectionToEdit = input<CourseSkeletonSection | null>(null);
    readonly isMutating = input<boolean>(false);
    readonly error = input<string | null>(null);
    readonly isOpen = input<boolean>(false);

    readonly isOpenChange = output<boolean>();
    readonly createSection = output<CreateCourseSectionDto>();
    readonly updateSection = output<{ id: string; dto: UpdateCourseSectionDto }>();
    readonly cancelEdit = output<void>();

    protected readonly editingSectionId = signal<string | null>(null);

    private readonly submit = createSubmitTracker({
        pending: this.isMutating,
        error: this.error,
        onSuccess: () => this.closeModal(),
    });
    protected readonly saveError = this.submit.saveError;

    protected readonly sectionForm = this.fb.group({
        title: this.fb.control('', [Validators.required, Validators.minLength(TITLE_MIN_LENGTH)]),
        slug: this.fb.control('', [Validators.required, Validators.pattern(SLUG_PATTERN)]),
        /**
         * Порядок секции = номер модуля («02»). Раньше поля не было: новые секции получали
         * orderIndex 0 и сталкивались с модулем 00 при назначении диапазонов.
         */
        orderIndex: this.fb.control('', [
            Validators.required,
            Validators.min(ORDER_INDEX_MIN),
            Validators.pattern(/^\d+$/),
        ]),
    });

    /** Следующий свободный порядковый номер для новой секции */
    readonly nextOrderIndex = input<number>(ORDER_INDEX_MIN);

    constructor() {
        // Одна точка синхронизации формы с режимом (было два конкурирующих effect)
        effect(() => {
            const open = this.isOpen();
            const section = this.sectionToEdit();
            if (!open && !section) return;

            untracked(() => {
                this.editingSectionId.set(section?.id ?? null);
                this.sectionForm.reset({
                    title: section?.title ?? '',
                    slug: section?.slug ?? '',
                    orderIndex: String(section?.orderIndex ?? this.nextOrderIndex()),
                });
            });
        });
    }

    protected onModalOpenChange(open: boolean): void {
        this.submit.reset();
        this.isOpenChange.emit(open);
        if (!open) {
            this.editingSectionId.set(null);
            this.cancelEdit.emit();
        }
    }

    protected closeModal(): void {
        this.onModalOpenChange(false);
    }

    protected submitSection(): void {
        if (this.sectionForm.invalid || this.isMutating()) return;

        const raw = this.sectionForm.getRawValue();
        const dto: CreateCourseSectionDto = {
            title: raw.title.trim(),
            slug: raw.slug.trim(),
            orderIndex: Number(raw.orderIndex),
        };
        const editingId = this.editingSectionId();

        this.submit.begin();

        if (editingId) {
            this.updateSection.emit({ id: editingId, dto });
        } else {
            this.createSection.emit(dto);
        }
    }
}
