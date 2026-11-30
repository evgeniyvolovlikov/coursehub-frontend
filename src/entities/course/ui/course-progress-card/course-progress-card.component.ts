import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseProgressStats } from '@shared/api/contracts';
import { CardComponent } from '@shared/ui/card';
import { IconComponent } from '@shared/ui/icon';
import { LinkComponent } from '@shared/ui/link';
import { ProgressBarComponent } from '@shared/ui/progress-bar';

@Component({
    selector: 'app-course-progress-card',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CardComponent,
        ProgressBarComponent,
        IconComponent,
        RouterLink,
        LinkComponent,
        TranslocoPipe,
    ],
    templateUrl: './course-progress-card.component.html',
    styleUrl: './course-progress-card.component.scss',
})
export class CourseProgressCardComponent {
    readonly navigateTo = input.required<string | string[]>();
    readonly progress = input.required<CourseProgressStats>();
    /** Query-параметры ссылки «Продолжить» (урок, на котором остановились) */
    readonly queryParams = input<Record<string, string> | null>(null);
    /** Подпись над ссылкой: «Урок 28 · …»; null — без подписи */
    readonly resumeHint = input<string | null>(null);
}
