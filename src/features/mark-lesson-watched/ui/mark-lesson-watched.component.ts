import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CheckboxComponent } from '@shared/ui/checkbox';

/**
 * Полностью контролируемый чекбокс: состояние = isCompleted из скелета курса.
 *
 * БЫЛО: для авторизованного пользователя нативный клик успевал переключить чекбокс
 * ДО ответа сервера; при ошибке toggle UI показывал «просмотрено», а сервер — нет.
 * Обе ветки if/else эмитили одно и то же, а UserStore инжектился только ради этого.
 * СТАЛО: нативное переключение всегда гасится, решение «войти или переключить»
 * принимает виджет, единственный источник истины — сервер.
 */
@Component({
    selector: 'app-mark-lesson-watched',
    standalone: true,
    imports: [CheckboxComponent, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-checkbox
            [checked]="isCompleted()"
            [disabled]="pending()"
            (click)="onClick($event)"
        >
            {{ 'lessonUi.view.watched' | transloco }}
        </app-checkbox>
    `,
})
export class MarkLessonWatchedComponent {
    readonly isCompleted = input<boolean>(false);
    /** Пока запрос в полёте — повторный клик заблокирован */
    readonly pending = input<boolean>(false);
    readonly toggled = output<void>();

    protected onClick(event: MouseEvent): void {
        // Клик по <label> генерирует второй click на <input> — реагируем один раз
        event.preventDefault();
        if (this.pending()) return;
        this.toggled.emit();
    }
}
