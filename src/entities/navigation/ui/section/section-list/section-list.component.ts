import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { SectionEntity } from '@shared/api/contracts';
import { ButtonComponent } from '@shared/ui/button';
import { ModalComponent } from '@shared/ui/modal';

/**
 * Список секций с кнопками редактирования и удаления.
 * Сетевой логики нет: удаление подтверждается локальной модалкой,
 * а решение (id) уходит в родителя через outputs.
 */
@Component({
    selector: 'app-section-list',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ButtonComponent, ModalComponent, TranslocoPipe],
    templateUrl: './section-list.component.html',
    styleUrl: './section-list.component.scss',
})
export class SectionListComponent {
    readonly sections = input.required<SectionEntity[]>();
    readonly isMutating = input<boolean>(false);

    readonly selectedSectionId = input<string | null>(null);

    readonly sectionSelect = output<string>();
    readonly addSection = output<void>();
    readonly requestEdit = output<SectionEntity>();
    readonly deleteSection = output<string>();

    protected readonly deletingSection = signal<SectionEntity | null>(null);

    protected requestDeleteSection(section: SectionEntity): void {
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
