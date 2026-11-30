import {
    ChangeDetectionStrategy,
    Component,
    effect,
    inject,
    input,
    model,
    output,
    untracked,
} from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseCoverageStore, CourseCoverageTableComponent } from '@entities/curriculum';
import { UserStore } from '@entities/user';

import { ButtonComponent } from '@shared/ui/button';
import { ModalComponent } from '@shared/ui/modal';

/**
 * «Программа курса»: обзорная таблица силлабуса в модалке — модули, уроки со статьями
 * и число статей. Грузится при первом открытии; после правок админом — заново при открытии.
 */
@Component({
    selector: 'app-course-syllabus-overview',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ModalComponent, ButtonComponent, CourseCoverageTableComponent, TranslocoPipe],
    providers: [CourseCoverageStore],
    templateUrl: './course-syllabus-overview.component.html',
    styleUrl: './course-syllabus-overview.component.scss',
})
export class CourseSyllabusOverviewComponent {
    protected readonly store = inject(CourseCoverageStore);
    private readonly userStore = inject(UserStore);

    readonly courseSlug = input.required<string>();
    readonly isOpen = model<boolean>(false);
    /** Открыть статью в справочнике — решает страница */
    readonly articleSelect = output<string>();

    protected readonly isAdmin = this.userStore.isAdmin;

    constructor() {
        effect(() => {
            const open = this.isOpen();
            const slug = this.courseSlug();
            // Админ мог поменять диапазоны или уроки статей — ему всегда свежие данные
            untracked(() => {
                if (open) this.store.load(slug, this.isAdmin());
            });
        });
    }

    protected retry(): void {
        this.store.load(this.courseSlug(), true);
    }

    protected onArticleSelect(id: string): void {
        this.isOpen.set(false);
        this.articleSelect.emit(id);
    }
}
