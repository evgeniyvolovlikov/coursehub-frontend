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
    CourseSkeletonLesson,
    CourseSkeletonSection,
    CreateLessonDto,
    LessonDetail,
    UpdateLessonDto,
} from '@shared/api/contracts';

import { LessonFormModalComponent } from '../lesson-form-modal/lesson-form-modal.component';
import { LessonListComponent } from '../lesson-list/lesson-list.component';

/**
 * Координатор: связывает список уроков и модалку с формой.
 * Вся сетевая логика — в родителе (manage-course) через outputs.
 * Локальное состояние — только isModalOpen.
 */
@Component({
    selector: 'app-lesson-manager',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LessonListComponent, LessonFormModalComponent],
    templateUrl: './lesson-manager.component.html',
    styleUrl: './lesson-manager.component.scss',
})
export class LessonManagerComponent {
    // ─── Inputs (проброс из manage-course) ─────────────────

    readonly lessons = input.required<CourseSkeletonLesson[]>();
    /** Номера ВСЕХ уроков курса (lessons может быть отфильтрован по секции) */
    readonly allLessonNumbers = input<number[]>([]);
    readonly sections = input<CourseSkeletonSection[]>([]);
    readonly defaultSectionId = input<string | null>(null);
    readonly lessonToEdit = input<LessonDetail | null>(null);
    readonly isMutating = input<boolean>(false);
    /** Ошибка последней операции из стора: модалка остаётся открытой, если сохранение не удалось */
    readonly error = input<string | null>(null);

    // ─── Outputs (проброс в manage-course) ─────────────────

    readonly createLesson = output<CreateLessonDto>();
    readonly updateLesson = output<{ id: string; dto: UpdateLessonDto }>();
    readonly deleteLesson = output<string>();
    readonly requestEdit = output<string>();
    readonly cancelEdit = output<void>();

    constructor() {
        effect(() => {
            const lesson = this.lessonToEdit();
            if (lesson) {
                this.isModalOpen.set(true);
            }
        });
    }

    // ─── Local state ───────────────────────────────────────

    protected readonly isModalOpen = signal(false);

    /**
     * Номер для нового урока: следующий после максимального. БЫЛО: lessons().length + 1 —
     * при фильтре по секции (displayedLessons) номер совпадал с занятым (409 LessonNumberTaken).
     */
    protected readonly nextOrder = computed(
        () => this.allLessonNumbers().reduce((max, n) => Math.max(max, n), 0) + 1,
    );

    // ─── Handlers ───────────────────────────────────────────

    protected openCreateModal(): void {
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
