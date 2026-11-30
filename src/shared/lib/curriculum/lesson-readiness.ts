import type { LessonContentBlock } from '../../api/contracts';

/**
 * Готовность уроков и модулей. Источник — только isReady урока (бекенд вычисляет его по видео или тексту):
 * модуль «в разработке», пока в нём нет ни одного готового урока. Ничего не хранится и не
 * ставится вручную — как и сам модуль, который вычисляется по номеру урока.
 */
export interface ReadinessLesson {
    readonly id: string;
    readonly isReady: boolean;
}

/**
 * Готовность урока вычисляется по наличию видео или непустого текстового материала.
 * Ручного флага «опубликован/в разработке» нет — он расходился бы с фактом.
 */
export const isLessonReady = (
    videoUrl: string | null | undefined,
    block?: LessonContentBlock | null,
): boolean =>
    (typeof videoUrl === 'string' && videoUrl.trim().length > 0) ||
    (block?.type === 'TEXT' && block.data.content.trim().length > 0);

/** Модуль в разработке: нет ни одного готового урока (пустой модуль — тоже) */
export const isModuleInDevelopment = (
    lessons: readonly Pick<ReadinessLesson, 'isReady'>[],
): boolean => !lessons.some((lesson) => lesson.isReady);

/** Следующий готовый урок после fromId; fromId не найден — первый готовый */
export const findNextReadyLesson = <T extends ReadinessLesson>(
    lessons: readonly T[],
    fromId: string | null,
): T | null => {
    const index = lessons.findIndex((lesson) => lesson.id === fromId);
    return lessons.slice(index + 1).find((lesson) => lesson.isReady) ?? null;
};

/** Куда отправить с неготового урока: следующий готовый, иначе первый готовый в курсе */
export const findNearestReadyLesson = <T extends ReadinessLesson>(
    lessons: readonly T[],
    fromId: string | null,
): T | null =>
    findNextReadyLesson(lessons, fromId) ??
    lessons.find((lesson) => lesson.isReady && lesson.id !== fromId) ??
    null;
