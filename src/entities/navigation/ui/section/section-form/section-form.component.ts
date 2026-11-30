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
    CreateSectionDto,
    SectionEntity,
    TITLE_MAX_LENGTH,
    UpdateSectionDto,
} from '@shared/api/contracts';
import { createSubmitTracker } from '@shared/lib/forms/submit-tracker';
import { ButtonComponent } from '@shared/ui/button';
import { InputComponent } from '@shared/ui/input';
import { ModalComponent } from '@shared/ui/modal';

import { NAVIGATION_TITLE_MIN_LENGTH, toOrderIndex } from '../../../model/navigation-form.utils';

/**
 * Модалка секции навигации: создание и редактирование. Dumb: только форма и outputs.
 *
 * B5 (сверка с бекендом): GET /articles/navigation-tree НЕ отдаёт orderIndex, поэтому
 * в форму редактирования подставляется позиция в списке, а не значение из БД.
 * БЫЛО: orderIndex уходил в PATCH всегда → любая правка названия перезаписывала порядок.
 * СТАЛО: в PATCH orderIndex попадает, только если пользователь изменил поле.
 * Шаблон section-form.component.html без изменений.
 */
@Component({
    selector: 'app-section-form-modal',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule, ButtonComponent, InputComponent, ModalComponent, TranslocoPipe],
    templateUrl: './section-form.component.html',
    styleUrl: './section-form.component.scss',
})
export class SectionFormModalComponent {
    private readonly fb = inject(NonNullableFormBuilder);

    readonly sectionToEdit = input<SectionEntity | null>(null);
    readonly isMutating = input<boolean>(false);
    /** Ошибка последней операции из стора: если сохранение не удалось, модалка остаётся открытой */
    readonly error = input<string | null>(null);
    readonly isOpen = input<boolean>(false);
    /** Порядковый номер для новой секции */
    readonly nextOrder = input<number>(1);

    readonly isOpenChange = output<boolean>();
    readonly createSection = output<CreateSectionDto>();
    readonly updateSection = output<{ id: string; dto: UpdateSectionDto }>();
    readonly cancelEdit = output<void>();

    protected readonly editingSectionId = signal<string | null>(null);

    private readonly submit = createSubmitTracker({
        pending: this.isMutating,
        error: this.error,
        onSuccess: () => this.closeModal(),
    });
    protected readonly saveError = this.submit.saveError;

    /** create-section.dto.ts: title @IsNotEmpty (MaxLength нет — берём общий лимит 255), orderIndex @IsInt */
    protected readonly sectionForm = this.fb.group({
        title: this.fb.control('', [
            Validators.required,
            Validators.minLength(NAVIGATION_TITLE_MIN_LENGTH),
            Validators.maxLength(TITLE_MAX_LENGTH),
        ]),
        orderIndex: this.fb.control(0, [Validators.min(0)]),
    });

    constructor() {
        // Одна точка синхронизации формы с режимом (было два конкурирующих effect)
        effect(() => {
            const open = this.isOpen();
            const section = this.sectionToEdit();
            if (!open && !section) return;

            untracked(() => {
                this.editingSectionId.set(section?.id ?? null);
                // reset, а не setValue: сбрасывает dirty — от него зависит, уйдёт ли orderIndex
                this.sectionForm.reset({
                    title: section?.title ?? '',
                    orderIndex: section?.orderIndex ?? this.nextOrder(),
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

        const { title, orderIndex } = this.sectionForm.controls;
        const editingId = this.editingSectionId();

        this.submit.begin();

        if (editingId) {
            this.updateSection.emit({
                id: editingId,
                dto: {
                    title: title.value.trim(),
                    ...(orderIndex.dirty ? { orderIndex: toOrderIndex(orderIndex.value) } : {}),
                },
            });
        } else {
            // Создание: бекенд по умолчанию ставит 0 (новая секция встала бы первой) — шлём явно
            this.createSection.emit({
                title: title.value.trim(),
                orderIndex: toOrderIndex(orderIndex.value),
            });
        }
    }
}
