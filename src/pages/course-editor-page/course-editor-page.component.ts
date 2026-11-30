import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';

import { ManageCourseComponent } from '@features/manage-course';

import { UnsavedChangesAware } from '@shared/utils/lib/unsaved-changes';

@Component({
    selector: 'app-course-editor-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ManageCourseComponent],
    template: `<app-manage-course [courseSlug]="slug() || null" />`,
})
export class CourseEditorPageComponent implements UnsavedChangesAware {
    readonly slug = input<string | undefined>();

    private readonly manageCourse = viewChild(ManageCourseComponent);

    /** Проверяет маршрутный гвард unsavedChangesGuard перед уходом со страницы */
    hasUnsavedChanges(): boolean {
        return this.manageCourse()?.hasUnsavedChanges() ?? false;
    }
}
