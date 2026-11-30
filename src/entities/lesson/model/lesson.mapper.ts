import { CourseSkeletonLesson, LessonEntity } from '@shared/api/contracts';
import { isLessonReady } from '@shared/lib/curriculum/lesson-readiness';

/**
 * БЫЛО: `lesson as CourseSkeletonLesson` в LessonAdminStore — каст скрывал, что
 * LessonEntity несёт courseId/videoUrl/createdAt, которых в скелете нет
 * (CourseSkeletonLessonEntity = Omit<LessonDetail, 'courseId' | 'videoUrl'>), и терял isCompleted. Явный маппер — проверяемая TS граница между моделями.
 */
export function toSkeletonLesson(
    lesson: LessonEntity,
    previous?: CourseSkeletonLesson,
): CourseSkeletonLesson {
    return {
        id: lesson.id,
        sequenceOrder: lesson.sequenceOrder,
        title: lesson.title,
        description: lesson.description,
        durationSeconds: lesson.durationSeconds,
        isFree: lesson.isFree,
        hasCodeEditor: lesson.hasCodeEditor,
        sectionId: lesson.sectionId,
        block: lesson.block,
        // Изменилось видео или текст — статус «Готовится» в сайдбаре меняется сразу
        isReady: isLessonReady(lesson.videoUrl, lesson.block),
        isCompleted: previous?.isCompleted,
        // Ответ CRUD урока не несёт статей: связи меняются только через PUT /articles/:id/lessons
        articles: previous?.articles ?? [],
    };
}
