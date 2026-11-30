import { TextFormat } from '@shared/api/contracts';
import { SelectOption } from '@shared/ui/select';

export const TEXT_FORMAT_OPTIONS: SelectOption[] = [
    { value: 'MARKDOWN', label: 'Markdown' },
    { value: 'HTML', label: 'HTML' },
];

/**
 * Дискриминатор блока урока (LessonTextBlockDto: `@IsIn(['TEXT'])`).
 * `as const` обязателен: без него литерал расширяется до string и не проходит в CreateLessonDto.
 */
export const LESSON_BLOCK_TYPE = 'TEXT' as const;

export const DEFAULT_TEXT_FORMAT: TextFormat = 'MARKDOWN';
