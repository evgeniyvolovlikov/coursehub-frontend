import { CourseSkeleton } from '@shared/api/contracts';

/** Урок статьи в редакторе: номер → урок курса и его модуль (как его вычислил сервер) */
export interface ArticleLessonPreview {
    number: number;
    lessonId: string | null;
    title: string | null;
    /** «02 · Signals»; null — урок без модуля или не найден */
    module: string | null;
}

export interface ArticleLessonsResolution {
    items: ArticleLessonPreview[];
    /** id найденных уроков в порядке номеров — тело PUT /articles/:id/lessons */
    lessonIds: string[];
    /** Номера, которых нет в курсе: сохранять нельзя */
    missing: number[];
}

/**
 * Сквозные номера → уроки курса. Модуль берётся из скелета (секция урока с moduleNumber),
 * то есть ровно тот, что вычислил сервер: клиент модуль не выбирает и не пересчитывает.
 */
export function resolveArticleLessons(
    numbers: readonly number[],
    course: CourseSkeleton | null,
): ArticleLessonsResolution {
    const sections = course?.sections ?? [];
    const byNumber = new Map(
        [...sections.flatMap((s) => s.lessons), ...(course?.unsectionedLessons ?? [])].map(
            (lesson) => [lesson.sequenceOrder, lesson],
        ),
    );
    const sectionById = new Map(sections.map((section) => [section.id, section]));

    const items = numbers.map((number): ArticleLessonPreview => {
        const lesson = byNumber.get(number);
        const section = lesson?.sectionId ? sectionById.get(lesson.sectionId) : undefined;
        return {
            number,
            lessonId: lesson?.id ?? null,
            title: lesson?.title ?? null,
            module: section?.moduleNumber ? `${section.moduleNumber} · ${section.title}` : null,
        };
    });

    return {
        items,
        lessonIds: items.flatMap((item) => (item.lessonId ? [item.lessonId] : [])),
        missing: items.filter((item) => item.lessonId === null).map((item) => item.number),
    };
}
