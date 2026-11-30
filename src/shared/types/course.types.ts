/**
 * @deprecated Шим на время миграции: типы теперь выводятся из Zod-схем в @shared/api/contracts.
 * Замените импорты и удалите файл (eslint: no-restricted-imports на @shared/types/*).
 */
export * from '../api/contracts/course.contract';
/** @deprecated алиас старого имени */
export type { CourseProgressStats as CourseProgress } from '../api/contracts/course.contract';
