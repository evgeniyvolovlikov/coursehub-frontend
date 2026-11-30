/**
 * @deprecated Шим на время миграции: типы теперь выводятся из Zod-схем в @shared/api/contracts.
 * Замените импорты и удалите файл (eslint: no-restricted-imports на @shared/types/*).
 */
export type {
    LessonContentBlockData as ContentBlockData,
    LessonEntity,
    LessonDetail,
    ToggleLessonProgressResponse,
    CreateLessonDto,
    UpdateLessonDto,
} from '../api/contracts/lesson.contract';
export type { TextFormat } from '../api/contracts/article.contract';
