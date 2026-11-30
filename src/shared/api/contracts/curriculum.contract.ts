import * as z from 'zod';

import { IdSchema, nullable } from './common.contract';

/**
 * Связь «Статья → Урок → Модуль» — зеркало curriculum.entity.ts бекенда.
 *
 * Модуль урока и статьи всегда вычисляет сервер по номеру урока и диапазонам модулей:
 * клиент его не выбирает и не хранит, а только показывает то, что пришло в ответе.
 * Агрегаты обзорной таблицы (статей по модулям, итог 78) — тоже только с сервера.
 */

// ─── Код статьи боковой панели: Гл-08 ────────────────────────────────────

export const ArticleKindSchema = z.enum(['GLOSSARY', 'CHEATSHEET', 'ALGORITHM', 'INTERVIEW_TASK']);
export const ArticlePrioritySchema = z.enum(['P1', 'P2', 'P3']);

export type ArticleKind = z.infer<typeof ArticleKindSchema>;
export type ArticlePriority = z.infer<typeof ArticlePrioritySchema>;

/** Порядок как в «Плане статей»: Гл → Шп → Ал → Зд */
export const ARTICLE_KINDS: readonly ArticleKind[] = ArticleKindSchema.options;
export const ARTICLE_PRIORITIES: readonly ArticlePriority[] = ArticlePrioritySchema.options;

/** article-code.ts бекенда: префикс кода по типу */
export const ARTICLE_KIND_PREFIX: Readonly<Record<ArticleKind, string>> = {
    GLOSSARY: 'Гл',
    CHEATSHEET: 'Шп',
    ALGORITHM: 'Ал',
    INTERVIEW_TASK: 'Зд',
};

/** Название типа — ключ основного словаря (curriculum.kind.*); префикс кода не переводится */
export const ARTICLE_KIND_LABEL_KEY: Readonly<Record<ArticleKind, string>> = {
    GLOSSARY: 'curriculum.kind.GLOSSARY',
    CHEATSHEET: 'curriculum.kind.CHEATSHEET',
    ALGORITHM: 'curriculum.kind.ALGORITHM',
    INTERVIEW_TASK: 'curriculum.kind.INTERVIEW_TASK',
};

/** ARTICLE_KIND_NUMBER_MIN / MAX бекенда: номер внутри типа, 1..99 */
export const ARTICLE_KIND_NUMBER = { MIN: 1, MAX: 99 } as const;

/** «Гл-08»: формат 1:1 с formatArticleCode бекенда (номер — минимум две цифры) */
export function formatArticleCode(code: { kind: ArticleKind; kindNumber: number }): string {
    return `${ARTICLE_KIND_PREFIX[code.kind]}-${String(code.kindNumber).padStart(2, '0')}`;
}

/** Номер модуля «02»: 1:1 с formatModuleNumber бекенда */
export function formatModuleNumber(orderIndex: number): string {
    return String(orderIndex).padStart(2, '0');
}

const KIND_ORDER = new Map(ARTICLE_KINDS.map((kind, index) => [kind, index]));

/** Сортировка как в «Плане статей»: по типу, затем по номеру */
export function compareArticleCodes(
    a: { kind: ArticleKind; kindNumber: number },
    b: { kind: ArticleKind; kindNumber: number },
): number {
    return (
        (KIND_ORDER.get(a.kind) ?? 0) - (KIND_ORDER.get(b.kind) ?? 0) || a.kindNumber - b.kindNumber
    );
}

// ─── Ссылки ───────────────────────────────────────────────────────────────

/** Номер модуля «02», название и диапазон сквозных номеров уроков */
export const ModuleRefSchema = z.object({
    id: IdSchema,
    number: z.string(),
    title: z.string(),
    lessonFrom: z.number().int(),
    lessonTo: z.number().int(),
});

/**
 * Статья по коду в колонке «Статьи» и обзорной таблице. Код виден всегда (силлабус
 * показывает и запланированные статьи), а id/slug/title — только опубликованных или админу.
 */
export const ArticleCodeRefSchema = z.object({
    code: z.string(),
    kind: ArticleKindSchema,
    kindNumber: z.number().int(),
    published: z.boolean(),
    id: nullable(IdSchema),
    slug: nullable(z.string()),
    title: nullable(z.string()),
});

/** Урок статьи: для «Смотреть в уроке N» */
export const ArticleLessonRefSchema = z.object({
    id: IdSchema,
    number: z.number().int(),
    title: z.string(),
    courseId: IdSchema,
    courseSlug: z.string(),
});

/** Уроки и модули статьи: GET /articles/:id (поля статьи), PUT /articles/:id/lessons */
export const ArticleCurriculumSchema = z.object({
    lessons: z.array(ArticleLessonRefSchema),
    modules: z.array(ModuleRefSchema),
});

// ─── Боковая панель урока (GET /courses/:slug/lessons/:lessonId/articles) ──

export const PanelArticleSchema = z.object({
    id: IdSchema,
    slug: z.string(),
    title: z.string(),
    code: z.string(),
    kind: ArticleKindSchema,
    kindNumber: z.number().int(),
    priority: nullable(ArticlePrioritySchema),
    status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
    /** Номера всех уроков статьи в курсе */
    lessons: z.array(z.number().int()),
});

/**
 * scope = lesson — статьи урока; module — у урока статей нет, показаны статьи его модуля.
 * Черновики сервер отдаёт только админу.
 */
export const LessonPanelArticlesSchema = z.object({
    lessonId: IdSchema,
    lessonNumber: z.number().int(),
    module: nullable(ModuleRefSchema),
    scope: z.enum(['lesson', 'module']),
    items: z.array(PanelArticleSchema),
});

// ─── Каталог курса для фильтра справочника (GET /courses/:slug/articles) ─────

/** Статья панели + id модулей её уроков (модули вычисляет сервер по номерам уроков) */
export const CatalogArticleSchema = PanelArticleSchema.extend({
    moduleIds: z.array(IdSchema),
});

export const CourseArticleCatalogSchema = z.object({
    courseId: IdSchema,
    courseSlug: z.string(),
    /** Модули по порядку уроков */
    modules: z.array(ModuleRefSchema),
    /** Порядок «Плана статей»: Гл → Шп → Ал → Зд; черновики — только админу */
    items: z.array(CatalogArticleSchema),
});

// ─── Обзорная таблица (GET /courses/:slug/article-coverage) ─────────────

export const ModuleCoverageSchema = z.object({
    module: ModuleRefSchema,
    lessonsTotal: z.number().int().nonnegative(),
    lessonsCreated: z.number().int().nonnegative(),
    lessonsWithArticles: z.number().int().nonnegative(),
    articlesCount: z.number().int().nonnegative(),
    articles: z.array(ArticleCodeRefSchema),
});

export const CourseArticleCoverageSchema = z.object({
    courseId: IdSchema,
    courseSlug: z.string(),
    modules: z.array(ModuleCoverageSchema),
    totals: z.object({
        lessons: z.number().int().nonnegative(),
        lessonsWithArticles: z.number().int().nonnegative(),
        /** Уникальных статей курса — НЕ сумма по модулям */
        articles: z.number().int().nonnegative(),
        /** Сумма по модулям: статья из двух модулей считается в обоих */
        articlesAcrossModules: z.number().int().nonnegative(),
    }),
    articlesWithoutLessons: z.array(ArticleCodeRefSchema),
    lessonsOutsideModules: z.array(z.number().int()),
});

// ─── Диапазоны модулей (PUT /courses/:courseId/module-ranges) ─────────────

export const CourseModuleRangeSchema = z.object({
    sectionId: IdSchema,
    title: z.string(),
    orderIndex: z.number().int(),
    lessonFrom: z.number().int(),
    lessonTo: z.number().int(),
});

export const ReplaceModuleRangesResultSchema = z.object({
    modules: z.array(CourseModuleRangeSchema),
    lessonsReassigned: z.number().int().nonnegative(),
});

export type ModuleRef = z.infer<typeof ModuleRefSchema>;
export type ArticleCodeRef = z.infer<typeof ArticleCodeRefSchema>;
export type ArticleLessonRef = z.infer<typeof ArticleLessonRefSchema>;
export type ArticleCurriculum = z.infer<typeof ArticleCurriculumSchema>;
export type PanelArticle = z.infer<typeof PanelArticleSchema>;
export type LessonPanelArticles = z.infer<typeof LessonPanelArticlesSchema>;
export type CatalogArticle = z.infer<typeof CatalogArticleSchema>;
export type CourseArticleCatalog = z.infer<typeof CourseArticleCatalogSchema>;
export type ModuleCoverage = z.infer<typeof ModuleCoverageSchema>;
export type CourseArticleCoverage = z.infer<typeof CourseArticleCoverageSchema>;
export type CourseModuleRange = z.infer<typeof CourseModuleRangeSchema>;
export type ReplaceModuleRangesResult = z.infer<typeof ReplaceModuleRangesResultSchema>;

// ─── DTO ──────────────────────────────────────────────────────────────────

/** set-article-lessons.dto.ts: полная замена уроков статьи, до 50 уроков */
export const ARTICLE_LESSONS_MAX = 50;

export interface SetArticleLessonsDto {
    lessonIds: string[];
}

/** replace-module-ranges.dto.ts: все модули курса разом, диапазоны встык с урока 1 */
export interface ModuleRangeDto {
    sectionId: string;
    lessonFrom: number;
    lessonTo: number;
}

export interface ReplaceModuleRangesDto {
    modules: ModuleRangeDto[];
}
