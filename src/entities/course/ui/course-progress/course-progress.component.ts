import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseProgressStats } from '@shared/api/contracts';
import { CircularProgressComponent } from '@shared/ui/circular-progress';

@Component({
    selector: 'app-course-progress',
    standalone: true,
    imports: [CircularProgressComponent, TranslocoPipe],
    templateUrl: './course-progress.component.html',
    styleUrl: './course-progress.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseProgressComponent {
    readonly progress = input.required<CourseProgressStats>();
}
