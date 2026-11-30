import * as z from 'zod';

import { TextFormatSchema } from './article.contract';
import { IdSchema, IsoDateSchema, nullable } from './common.contract';

/**
 * Сверено с course.entity.ts (LessonTextBlock) и manage-lesson.dto.ts (LessonTextBlockDto):
 * дискриминатор — литерал 'TEXT'. Старый тип фронта (`type: TextFormat`) был неверным.
 */
export const LessonContentBlockSchema = z.object({
    type: z.literal('TEXT'),
    data: z.object({
        format: TextFormatSchema,
        content: z.string(),
    }),
});

const LessonBaseSchema = z.object({
    id: IdSchema,
    courseId: IdSchema,
    sectionId: nullable(IdSchema),
    sequenceOrder: z.number().int(),
    title: z.string(),
    description: nullable(z.string()),
    /** Только если урок бесплатный или есть доступ к курсу */
    videoUrl: nullable(z.string()),
    durationSeconds: z.number().int().nonnegative(),
    isFree: z.boolean(),
    hasCodeEditor: z.boolean(),
    block: nullable(LessonContentBlockSchema),
});

/** Ответ админских CRUD */
export const LessonEntitySchema = LessonBaseSchema.extend({
    createdAt: IsoDateSchema,
    updatedAt: IsoDateSchema,
});

/** GET /api/courses/:slug/lessons/:lessonId */
export const LessonDetailSchema = LessonBaseSchema.extend({
    isCompleted: z.boolean().optional(),
});

/** POST /api/courses/lessons/:id/progress — toggle, сервер возвращает новое состояние */
export const ToggleLessonProgressResponseSchema = z.object({
    completed: z.boolean(),
});

export type LessonContentBlock = z.infer<typeof LessonContentBlockSchema>;
export type LessonContentBlockData = LessonContentBlock['data'];
export type LessonEntity = z.infer<typeof LessonEntitySchema>;
export type LessonDetail = z.infer<typeof LessonDetailSchema>;
export type ToggleLessonProgressResponse = z.infer<typeof ToggleLessonProgressResponseSchema>;

// ─── DTO (manage-lesson.dto.ts) ──────────────────────────────────────────

export const LESSON_LIMITS = {
    TITLE: 255,
    DESCRIPTION: 5000,
    /** LessonContentDataDto.content: @IsNotEmpty() @MaxLength(50000) */
    CONTENT: 50_000,
    SEQUENCE_ORDER_MIN: 0,
} as const;

export interface CreateLessonDto {
    /** @Min(0) */
    sequenceOrder: number;
    title: string;
    /** @MaxLength(5000) */
    description?: string;
    /** @IsUrl */
    videoUrl?: string;
    durationSeconds?: number;
    isFree?: boolean;
    hasCodeEditor?: boolean;
    /**
     * @deprecated Модуль урока вычисляет сервер по sequenceOrder и диапазонам модулей.
     * Учитывается только у курса без диапазонов (legacy); иначе совпадающее значение
     * игнорируется, а другой модуль — 400 LessonModuleMismatch. Форма его не отправляет.
     */
    sectionId?: string;
    /** LessonTextBlockDto — есть в Nest DTO; во фронтовом типе его не было (уходил через spread) */
    block?: { type: 'TEXT'; data: LessonContentBlockData };
}

/**
 * PATCH: `undefined` — не менять, `null` — очистить. @IsOptional() пропускает null,
 * use-case проверяет секцию только при truthy sectionId, репозиторий пишет null как есть.
 * БЫЛО: пустой селект секции / пустой контент просто не отправлялись — открепить урок
 * от секции или стереть его текст через редактор было невозможно.
 */
export type UpdateLessonDto = Partial<
    Omit<CreateLessonDto, 'sectionId' | 'block' | 'description' | 'videoUrl'>
> & {
    /** null — стереть описание */
    description?: string | null;
    /** null — убрать видео (пустое поле в редакторе) */
    videoUrl?: string | null;
    /** @deprecated см. CreateLessonDto.sectionId: null игнорируется, если у курса есть модули */
    sectionId?: string | null;
    block?: CreateLessonDto['block'] | null;
};
