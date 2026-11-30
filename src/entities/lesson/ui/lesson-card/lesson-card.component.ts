import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseSkeletonLesson } from '@shared/api/contracts';
import { injectDemoMode } from '@shared/config/environment.config';
import { ArticleCodeBadgeComponent } from '@shared/ui/article-code-badge';
import { IconComponent } from '@shared/ui/icon';

/**
 * B10 (сверка с бекендом): БЫЛО `isLocked = !isFree && !isCompleted` + disabled-кнопка.
 * Платный урок нельзя было открыть, пока он не отмечен пройденным, а отметить можно только
 * открыв его — купившие курс пользователи не видели ни одного платного урока.
 *
 * Скелет не сообщает о доступе к курсу, поэтому решение о доступе принимает бекенд
 * при запросе детали (401 → «Войдите», 403 → «Доступно с подпиской» в LessonContentStore).
 * Замок остаётся только визуальной меткой «платный». Когда бекенд добавит `hasAccess`
 * в скелет — вернуть блокировку как `isPaid() && !hasAccess`.
 */
@Component({
    selector: 'app-lesson-card',
    standalone: true,
    imports: [IconComponent, ArticleCodeBadgeComponent, TranslocoPipe],
    templateUrl: './lesson-card.component.html',
    styleUrl: './lesson-card.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonCardComponent {
    readonly lesson = input.required<CourseSkeletonLesson>();
    readonly isActive = input<boolean>(false);
    /** Урок ещё не записан и открыть его нельзя (админу — можно, решает виджет) */
    readonly disabled = input<boolean>(false);
    readonly selectLesson = output<string>();

    protected readonly demoMode = injectDemoMode();
    protected readonly isPaid = computed(() => !this.demoMode && !this.lesson().isFree);
    protected readonly isPending = computed(() => !this.lesson().isReady);
    protected readonly isCompleted = computed(() => this.lesson().isCompleted === true);
    /** Колонка «Статьи» силлабуса: «Гл-08 · Зд-20» */
    protected readonly codesLabel = computed(() =>
        this.lesson()
            .articles.map((ref) => ref.code)
            .join(' · '),
    );

    protected onSelect(): void {
        if (this.disabled()) return;
        this.selectLesson.emit(this.lesson().id);
    }
}
