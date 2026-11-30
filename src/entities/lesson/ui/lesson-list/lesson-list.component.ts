import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseSkeletonLesson, CourseSkeletonSection } from '@shared/api/contracts';
import { ArticleCodeBadgeComponent } from '@shared/ui/article-code-badge';
import { ButtonComponent } from '@shared/ui/button';
import { ModalComponent } from '@shared/ui/modal';

@Component({
    selector: 'app-lesson-list',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DecimalPipe,
        ButtonComponent,
        ModalComponent,
        ArticleCodeBadgeComponent,
        TranslocoPipe,
    ],
    templateUrl: './lesson-list.component.html',
    styleUrl: './lesson-list.component.scss',
})
export class LessonListComponent {
    readonly lessons = input.required<CourseSkeletonLesson[]>();
    readonly isMutating = input<boolean>(false);
    /** Секции курса — чтобы подписать модуль урока («02»), вычисленный сервером */
    readonly sections = input<CourseSkeletonSection[]>([]);

    readonly addLesson = output<void>();
    readonly requestEdit = output<string>();
    readonly deleteLesson = output<string>();

    protected readonly deletingLesson = signal<CourseSkeletonLesson | null>(null);

    private readonly moduleNumberBySection = computed(
        () =>
            new Map(
                this.sections().map((section) => [
                    section.id,
                    section.moduleNumber as string | null,
                ]),
            ),
    );

    protected moduleNumber(lesson: CourseSkeletonLesson): string | null {
        return lesson.sectionId
            ? (this.moduleNumberBySection().get(lesson.sectionId) ?? null)
            : null;
    }

    protected requestDeleteLesson(lesson: CourseSkeletonLesson): void {
        this.deletingLesson.set(lesson);
    }

    protected cancelDeleteLesson(): void {
        this.deletingLesson.set(null);
    }

    protected confirmDeleteLesson(): void {
        const target = this.deletingLesson();
        if (!target) return;

        this.deleteLesson.emit(target.id);
        this.cancelDeleteLesson();
    }
}
