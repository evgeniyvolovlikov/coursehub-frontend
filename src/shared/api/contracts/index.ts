/**
 * Публичный API контракта бекенда. Заменяет shared/types/{article,course,lesson,
 * navigation,profile,jwt,health,errors}.types.ts: типы выводятся из Zod-схем,
 * поэтому рантайм-проверка и TS-тип не могут разойтись.
 */
export * from './common.contract';
export * from './analytics.contract';
export * from './article.contract';
export * from './certificate.contract';
export * from './comment.contract';
export * from './course.contract';
export * from './curriculum.contract';
export * from './engagement.contract';
export * from './lesson.contract';
export * from './navigation.contract';
export * from './newsletter.contract';
export * from './notification.contract';
export * from './playback.contract';
export * from './profile.contract';
export * from './review.contract';
export * from './support.contract';
