import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { CourseProgressComponent } from '@entities/course';
import { LessonCardComponent } from '@entities/lesson';

import { CourseSidebarStore } from '../model/course-sidebar.store';

@Component({
    selector: 'app-course-sidebar-content',
    standalone: true,
    imports: [CourseProgressComponent, LessonCardComponent, TranslocoPipe],
    templateUrl: './course-sidebar-content.component.html',
    styleUrl: './course-sidebar-content.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseSidebarContentComponent {
    protected readonly store = inject(CourseSidebarStore);
}
