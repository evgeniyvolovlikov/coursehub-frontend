import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    input,
    output,
    signal,
} from '@angular/core';

import { CreateSectionDto, SectionEntity, UpdateSectionDto } from '@shared/api/contracts';

import { SectionFormModalComponent } from '../section-form/section-form.component';
import { SectionListComponent } from '../section-list/section-list.component';

/**
 * Координатор: связывает список секций и модалку с формой.
 * Вся сетевая логика — в фиче (article-navigation-management) через outputs.
 * Локальное состояние — только isModalOpen. Публичный метод openCreateModal
 * нужен фиче для кнопки «Создать секцию» в шапке страницы.
 */
@Component({
    selector: 'app-section-manager',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SectionListComponent, SectionFormModalComponent],
    templateUrl: './section-manager.component.html',
    styleUrl: './section-manager.component.scss',
})
export class SectionManagerComponent {
    // ─── Inputs (проброс из фичи) ─────────────────

    readonly sections = input.required<SectionEntity[]>();
    readonly selectedSectionId = input<string | null>(null);

    readonly sectionToEdit = input<SectionEntity | null>(null);
    readonly isMutating = input<boolean>(false);
    /** Ошибка последней операции из стора: модалка остаётся открытой, если сохранение не удалось */
    readonly error = input<string | null>(null);

    // ─── Outputs (проброс в фичу) ─────────────────

    readonly sectionSelect = output<string>();
    readonly createSection = output<CreateSectionDto>();
    readonly updateSection = output<{ id: string; dto: UpdateSectionDto }>();
    readonly deleteSection = output<string>();
    readonly requestEdit = output<SectionEntity>();
    readonly cancelEdit = output<void>();

    constructor() {
        effect(() => {
            const section = this.sectionToEdit();
            if (section) {
                this.isModalOpen.set(true);
            }
        });
    }

    // ─── Local state ───────────────────────────────

    protected readonly isModalOpen = signal(false);

    /** Порядковый номер для новой секции: max(orderIndex) + 1 */
    protected readonly nextOrder = computed(
        () => this.sections().reduce((max, section) => Math.max(max, section.orderIndex), 0) + 1,
    );

    // ─── Handlers ──────────────────────────────────

    /** Публичный: фича вызывает через template reference */
    openCreateModal(): void {
        this.isModalOpen.set(true);
    }

    protected onModalOpenChange(open: boolean): void {
        if (this.isModalOpen() === open) return; // защита от цикла

        this.isModalOpen.set(open);

        if (!open) {
            this.cancelEdit.emit();
        }
    }
}
