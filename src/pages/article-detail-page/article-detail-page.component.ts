import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { ArticleViewComponent } from '@entities/article';

import { ArticleLessonRef } from '@shared/api/contracts';
import { COURSE_PAGE_QUERY, RouteBuilder } from '@shared/config/routes.config';

@Component({
    selector: 'app-article-detail-page',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ArticleViewComponent],
    template: `
        <app-article-view
            [articleId]="id()"
            (lessonSelect)="openLesson($event)"
        />
    `,
})
export class ArticleDetailPageComponent {
    readonly id = input.required<string>();
    private readonly router = inject(Router);

    protected openLesson(lesson: ArticleLessonRef): void {
        void this.router.navigate([RouteBuilder.COURSE_DETAILS(lesson.courseSlug)], {
            queryParams: { [COURSE_PAGE_QUERY.LESSON]: lesson.id },
        });
    }
}
