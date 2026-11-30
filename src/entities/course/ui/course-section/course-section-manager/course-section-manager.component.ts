import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    input,
    output,
    signal,
} from '@angular/core';

import {
    CourseSkeletonSection,
    CreateCourseSectionDto,
    ReplaceModuleRangesDto,
    UpdateCourseSectionDto,
} from '@shared/api/contracts';

import { CourseModuleRangesFormModalComponent } from '../course-module-ranges-form/course-module-ranges-form.component';
import { CourseSectionFormModalComponent } from '../course-section-form/course-section-form.component';
import { CourseSectionListComponent } from '../course-section-list/course-section-list.component';

/**
 * Координатор: связывает список секций курса и модалку с формой.
 * Вся сетевая логика — в фиче (manage-course) через outputs.
 * Локальное состояние — только isModalOpen. Публичный метод openCreateModal
 * оставлен для единообразия с примером: фича может открыть модалку через template reference.
 */
@Component({
    selector: 'app-course-section-manager',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CourseSectionListComponent,
        CourseSectionFormModalComponent,
        CourseModuleRangesFormModalComponent,
    ],
    templateUrl: './course-section-manager.component.html',
    styleUrl: './course-section-manager.component.scss',
})
export class CourseSectionManagerComponent {
    // ─── Inputs (проброс из фичи) ─────────────────

    readonly sections = input.required<CourseSkeletonSection[]>();
    readonly selectedSectionId = input<string | null>(null);
    readonly sectionToEdit = input<CourseSkeletonSection | null>(null);
    readonly isMutating = input<boolean>(false);
    /** Ошибка последней операции из стора: модалка остаётся открытой, если сохранение не удалось */
    readonly error = input<string | null>(null);
    /** Максимальный номер урока курса: диапазоны модулей обязаны его покрыть */
    readonly maxLessonNumber = input<number | null>(null);

    // ─── Outputs (проброс в фичу) ─────────────────

    readonly sectionSelect = output<string>();
    readonly createSection = output<CreateCourseSectionDto>();
    readonly updateSection = output<{ id: string; dto: UpdateCourseSectionDto }>();
    readonly deleteSection = output<string>();
    readonly requestEdit = output<CourseSkeletonSection>();
    readonly cancelEdit = output<void>();
    readonly replaceModuleRanges = output<ReplaceModuleRangesDto>();

    constructor() {
        effect(() => {
            const section = this.sectionToEdit();
            if (section) {
                this.isModalOpen.set(true);
            }
        });
    }

    // ─── Local state ───────────────────────────────

    /** Новая секция встаёт в конец: номер модуля больше всех существующих */
    protected readonly nextOrderIndex = computed(() =>
        this.sections().reduce((max, section) => Math.max(max, section.orderIndex + 1), 0),
    );

    protected readonly isModalOpen = signal(false);
    protected readonly isRangesOpen = signal(false);

    // ─── Handlers ──────────────────────────────────

    /** Публичный: фича может вызвать через template reference */
    openCreateModal(): void {
        this.isModalOpen.set(true);
    }

    protected openRanges(): void {
        this.isRangesOpen.set(true);
    }

    protected onRangesOpenChange(open: boolean): void {
        this.isRangesOpen.set(open);
    }

    protected onModalOpenChange(open: boolean): void {
        if (this.isModalOpen() === open) return; // защита от цикла

        this.isModalOpen.set(open);

        if (!open) {
            this.cancelEdit.emit();
        }
    }
}
