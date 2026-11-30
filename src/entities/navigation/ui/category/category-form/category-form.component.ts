import {
    ChangeDetectionStrategy,
    Component,
    computed,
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
    CategoryEntity,
    CreateCategoryDto,
    SectionEntity,
    TITLE_MAX_LENGTH,
    UpdateCategoryDto,
} from '@shared/api/contracts';
import { createSubmitTracker } from '@shared/lib/forms/submit-tracker';
import { ButtonComponent } from '@shared/ui/button';
import { InputComponent } from '@shared/ui/input';
import { ModalComponent } from '@shared/ui/modal';
import { SelectComponent } from '@shared/ui/select';

import { NAVIGATION_TITLE_MIN_LENGTH, toOrderIndex } from '../../../model/navigation-form.utils';

/**
 * Модалка категории навигации: создание и редактирование. Dumb: только форма и outputs.
 *
 * B5: orderIndex в дереве навигации бекенд не отдаёт — в форме позиция в списке.
 * В PATCH он уходит, только если пользователь изменил поле (иначе затирался порядок в БД).
 * Шаблон category-form.component.html без изменений.
 */
@Component({
    selector: 'app-category-form-modal',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        ButtonComponent,
        InputComponent,
        ModalComponent,
        SelectComponent,
        TranslocoPipe,
    ],
    templateUrl: './category-form.component.html',
    styleUrl: './category-form.component.scss',
})
export class CategoryFormModalComponent {
    private readonly fb = inject(NonNullableFormBuilder);

    /** Секции для селекта «Родительская секция» */
    readonly sections = input.required<SectionEntity[]>();
    readonly categoryToEdit = input<CategoryEntity | null>(null);
    readonly isMutating = input<boolean>(false);
    readonly error = input<string | null>(null);
    readonly isOpen = input<boolean>(false);
    /** Порядковый номер для новой категории */
    readonly nextOrder = input<number>(1);

    readonly isOpenChange = output<boolean>();
    readonly createCategory = output<CreateCategoryDto>();
    readonly updateCategory = output<{ id: string; dto: UpdateCategoryDto }>();
    readonly cancelEdit = output<void>();

    protected readonly editingCategoryId = signal<string | null>(null);

    private readonly submit = createSubmitTracker({
        pending: this.isMutating,
        error: this.error,
        onSuccess: () => this.closeModal(),
    });
    protected readonly saveError = this.submit.saveError;

    /** create-category.dto.ts: title @IsNotEmpty, sectionId @IsUUID @IsNotEmpty, orderIndex @IsInt */
    protected readonly categoryForm = this.fb.group({
        sectionId: this.fb.control<string | null>(null, [Validators.required]),
        title: this.fb.control('', [
            Validators.required,
            Validators.minLength(NAVIGATION_TITLE_MIN_LENGTH),
            Validators.maxLength(TITLE_MAX_LENGTH),
        ]),
        orderIndex: this.fb.control(0, [Validators.min(0)]),
    });

    protected readonly sectionOptions = computed(() =>
        this.sections().map((section) => ({ value: section.id, label: section.title })),
    );

    constructor() {
        effect(() => {
            const open = this.isOpen();
            const category = this.categoryToEdit();
            if (!open && !category) return;

            untracked(() => {
                this.editingCategoryId.set(category?.id ?? null);
                // reset сбрасывает dirty: по нему решаем, отправлять ли orderIndex
                this.categoryForm.reset({
                    sectionId: category?.sectionId ?? null,
                    title: category?.title ?? '',
                    orderIndex: category?.orderIndex ?? this.nextOrder(),
                });
            });
        });
    }

    protected onModalOpenChange(open: boolean): void {
        this.submit.reset();
        this.isOpenChange.emit(open);
        if (!open) {
            this.editingCategoryId.set(null);
            this.cancelEdit.emit();
        }
    }

    protected closeModal(): void {
        this.onModalOpenChange(false);
    }

    protected submitCategory(): void {
        if (this.categoryForm.invalid || this.isMutating()) return;

        const { sectionId, title, orderIndex } = this.categoryForm.controls;
        // Validators.required не пропустит null, но TS об этом не знает
        if (!sectionId.value) return;

        const editingId = this.editingCategoryId();

        this.submit.begin();

        if (editingId) {
            this.updateCategory.emit({
                id: editingId,
                dto: {
                    title: title.value.trim(),
                    sectionId: sectionId.value,
                    ...(orderIndex.dirty ? { orderIndex: toOrderIndex(orderIndex.value) } : {}),
                },
            });
        } else {
            this.createCategory.emit({
                title: title.value.trim(),
                sectionId: sectionId.value,
                orderIndex: toOrderIndex(orderIndex.value),
            });
        }
    }
}
