import { Injectable } from '@angular/core';

import { Observable, map } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    CourseResume,
    CourseResumeSchema,
    LessonPosition,
    LessonPositionSchema,
    SaveLessonPositionDto,
} from '@shared/api/contracts';

/** playback.controller.ts: только для вошедших */
@Injectable({ providedIn: 'root' })
export class PlaybackApiService extends BaseApiService {
    position(lessonId: string): Observable<LessonPosition> {
        return this.get(ApiPaths.COURSES.LESSON_POSITION(lessonId), LessonPositionSchema);
    }

    /**
     * 204 No Content. keepalive — для сохранения при уходе со страницы: браузер доставит
     * запрос, даже если вкладку уже закрывают (fetch keepalive; sendBeacon не умеет
     * заголовок Authorization).
     */
    savePosition(
        lessonId: string,
        dto: SaveLessonPositionDto,
        keepalive = false,
    ): Observable<void> {
        return this.http
            .put<unknown>(this.url(ApiPaths.COURSES.LESSON_POSITION(lessonId)), dto, { keepalive })
            .pipe(map(() => undefined));
    }

    resume(slug: string): Observable<CourseResume> {
        return this.get(ApiPaths.COURSES.RESUME(slug), CourseResumeSchema);
    }
}
