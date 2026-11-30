import * as z from 'zod';

import { IdSchema, IsoDateSchema, nullable } from './common.contract';
import { ArticleCodeRefSchema } from './curriculum.contract';
import { LessonContentBlockSchema } from './lesson.contract';

export const MAX_COURSE_PRICE_MINOR = 100_000_000;
export const CoursePriceSchema = z.number().int().min(0).max(MAX_COURSE_PRICE_MINOR);

export const CoursePurchaseSchema = z.object({
    courseId: IdSchema,
    hasAccess: z.literal(true),
});
export type CoursePurchase = z.infer<typeof CoursePurchaseSchema>;

export const CourseStatusSchema = z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED']);
export type CourseStatus = z.infer<typeof CourseStatusSchema>;
export type CourseModerationAction = 'SUBMIT' | 'WITHDRAW' | 'APPROVE' | 'REJECT';

/** Совместимость со старыми ответами и фикстурами. */
export function courseStatusOf(course: {
    status?: CourseStatus;
    isPublished: boolean;
}): CourseStatus {
    return course.status ?? (course.isPublished ? 'PUBLISHED' : 'DRAFT');
}

export function canAuthorEdit(course: { status?: CourseStatus; isPublished: boolean }): boolean {
    const status = courseStatusOf(course);
    return status === 'DRAFT' || status === 'REJECTED';
}

export const CourseListItemSchema = z.object({
    id: IdSchema,
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    isPublished: z.boolean(),
    status: CourseStatusSchema.optional(),
    priceMinor: CoursePriceSchema.optional(),
});

export const CourseListSchema = z.array(CourseListItemSchema);
export type CourseListItem = z.infer<typeof CourseListItemSchema>;

// ─── Сущности ────────────────────────────────────────────────────────────

export const CourseEntitySchema = z.object({
    id: IdSchema,
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    isPublished: z.boolean(),
    status: CourseStatusSchema.optional(),
    priceMinor: CoursePriceSchema.optional(),
    createdAt: IsoDateSchema,
    updatedAt: IsoDateSchema,
});

export const CourseSectionEntitySchema = z.object({
    id: IdSchema,
    courseId: IdSchema,
    title: z.string(),
    slug: z.string(),
    orderIndex: z.number().int(),
    /**
     * Диапазон сквозных номеров уроков модуля (02 · Signals → 23..34), включительно.
     * null — секция не модуль. Меняется только через PUT /courses/:id/module-ranges.
     */
    lessonFrom: nullable(z.number().int()),
    lessonTo: nullable(z.number().int()),
    createdAt: IsoDateSchema,
    updatedAt: IsoDateSchema,
});

// ─── Скелет курса (GET /api/courses/:slug; videoUrl намеренно не отдаётся) ──

export const CourseSkeletonLessonSchema = z.object({
    id: IdSchema,
    sequenceOrder: z.number().int(),
    title: z.string(),
    description: nullable(z.string()),
    durationSeconds: z.number().int().nonnegative(),
    isFree: z.boolean(),
    hasCodeEditor: z.boolean(),
    sectionId: nullable(IdSchema),
    /**
     * CourseSkeletonLessonEntity = LessonDetail без courseId/videoUrl, т.е. С block.
     * Для платных уроков без доступа бекенд отдаёт block: null (hidePaidContent).
     */
    block: nullable(LessonContentBlockSchema),
    /**
     * Готовность урока (видео или непустой текст) вычисляется бекендом.
     * false — «Готовится». default(true) — совместимость со старым бекендом.
     */
    isReady: z.boolean().default(true),
    /** Приходит только с cookie; `undefined` — «гость», а не «не пройден» */
    isCompleted: z.boolean().optional(),
    /**
     * Колонка «Статьи» силлабуса: коды статей урока (Гл-08 · Зд-20), включая запланированные.
     * У черновика для студента виден только код. default([]) — совместимость со старым бекендом.
     */
    articles: z.array(ArticleCodeRefSchema).default([]),
});

export const CourseSkeletonSectionSchema = z.object({
    id: IdSchema,
    title: z.string(),
    slug: z.string(),
    orderIndex: z.number().int(),
    /** Номер модуля «02»; null — секция не является модулем (у курса нет диапазонов) */
    moduleNumber: nullable(z.string()),
    lessonFrom: nullable(z.number().int()),
    lessonTo: nullable(z.number().int()),
    lessons: z.array(CourseSkeletonLessonSchema),
});

export const CourseSkeletonSchema = z.object({
    id: IdSchema,
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    isPublished: z.boolean(),
    status: CourseStatusSchema.optional(),
    priceMinor: CoursePriceSchema.optional(),
    ownerId: IdSchema.nullable().optional(),
    sections: z.array(CourseSkeletonSectionSchema),
    /**
     * Уроки без секции (созданы без sectionId или секция удалена — FK ON DELETE SET NULL).
     * БЫЛО: фронт поле не знал → такие уроки не было видно ни в сайдбаре, ни в админке,
     * а прогресс в сайдбаре (по секциям) расходился с GET /progress (по всем урокам).
     * default([]) — совместимость со старым бекендом, где поля не было.
     */
    unsectionedLessons: z.array(CourseSkeletonLessonSchema).default([]),
});

// ─── Прогресс (GET /api/courses/:slug/progress) ───────────────────────────

export const CourseProgressStatsSchema = z.object({
    courseId: IdSchema,
    courseSlug: z.string(),
    courseTitle: z.string(),
    totalLessons: z.number().int().nonnegative(),
    completedLessons: z.number().int().nonnegative(),
    /** Округлён на бекенде; клэмп 0–100 делает UI (ProgressBar) */
    percentage: z.number(),
});

export type CourseEntity = z.infer<typeof CourseEntitySchema>;
export type CourseSectionEntity = z.infer<typeof CourseSectionEntitySchema>;
export type CourseSkeletonLesson = z.infer<typeof CourseSkeletonLessonSchema>;
export type CourseSkeletonSection = z.infer<typeof CourseSkeletonSectionSchema>;
export type CourseSkeleton = z.infer<typeof CourseSkeletonSchema>;
export type CourseProgressStats = z.infer<typeof CourseProgressStatsSchema>;

// ─── DTO (manage-course.dto.ts: description MaxLength(5000)) ───────────────

export const COURSE_DESCRIPTION_MAX_LENGTH = 5000;

export interface CreateCourseDto {
    slug: string;
    title: string;
    description: string;
    isPublished?: boolean;
    priceMinor?: number;
}

export type UpdateCourseDto = Partial<CreateCourseDto>;

export interface CreateCourseSectionDto {
    title: string;
    slug: string;
    orderIndex?: number;
}

export type UpdateCourseSectionDto = Partial<CreateCourseSectionDto>;
