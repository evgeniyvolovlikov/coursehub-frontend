import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { TranslocoDirective } from '@jsverse/transloco';

import { CourseSkeletonLesson } from '@shared/api/contracts';
import { IconComponent } from '@shared/ui/icon';

import { provideLessonI18n } from '../../i18n/lesson-i18n.scope';

const SECONDS_IN_MINUTE = 60;

/**
 * БЫЛО: склонение «минута/минуты/минут» вручную через Intl.PluralRules('ru-RU') — только русский.
 * СТАЛО: ICU-ключ lesson.duration, правила плюрализации — свои в каждом словаре
 * (в русском one/few/many, в английском one/other, в китайском форм нет).
 */
@Component({
    selector: 'app-lesson-header',
    standalone: true,
    imports: [IconComponent, TranslocoDirective],
    providers: [provideLessonI18n()],
    templateUrl: './lesson-header.component.html',
    styleUrl: './lesson-header.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonHeaderComponent {
    readonly lesson = input.required<CourseSkeletonLesson>();

    /** Компонент считает число, текст и склонение — дело словаря */
    protected readonly minutes = computed(() =>
        Math.round(this.lesson().durationSeconds / SECONDS_IN_MINUTE),
    );
}
