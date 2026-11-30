import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseSkeletonSection } from '@shared/api/contracts';
import { ButtonComponent } from '@shared/ui/button';
import { ModalComponent } from '@shared/ui/modal';

/**
 * Список секций курса с выбором, редактированием и удалением.
 * Сетевой логики нет: удаление подтверждается локальной модалкой,
 * а решение (объект/id) уходит в родителя через outputs.
 */
@Component({
    selector: 'app-course-section-list',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ButtonComponent, ModalComponent, TranslocoPipe],
    templateUrl: './course-section-list.component.html',
    styleUrl: './course-section-list.component.scss',
})
export class CourseSectionListComponent {
    readonly sections = input.required<CourseSkeletonSection[]>();
    /** Выбранная секция — её уроки показываются в lesson-manager */
    readonly selectedSectionId = input<string | null>(null);
    readonly isMutating = input<boolean>(false);

    readonly addSection = output<void>();
    /** Открыть форму диапазонов модулей (все модули курса разом) */
    readonly editRanges = output<void>();
    readonly sectionSelect = output<string>();
    readonly requestEdit = output<CourseSkeletonSection>();
    readonly deleteSection = output<string>();

    protected readonly deletingSection = signal<CourseSkeletonSection | null>(null);

    /** Секция с диапазоном уроков — модуль силлабуса; удалить её сервер не даст (409) */
    protected isModule(section: CourseSkeletonSection): boolean {
        return section.lessonFrom !== null && section.lessonTo !== null;
    }

    protected requestDeleteSection(section: CourseSkeletonSection): void {
        this.deletingSection.set(section);
    }

    protected cancelDeleteSection(): void {
        this.deletingSection.set(null);
    }

    protected confirmDeleteSection(): void {
        const target = this.deletingSection();
        if (!target) return;

        this.deleteSection.emit(target.id);
        this.cancelDeleteSection();
    }
}
