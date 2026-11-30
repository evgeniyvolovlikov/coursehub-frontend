import * as z from 'zod';

import { IdSchema, IsoDateSchema, nullable } from './common.contract';
import {
    ArticleKind,
    ArticleKindSchema,
    ArticleLessonRefSchema,
    ArticlePriority,
    ArticlePrioritySchema,
    ModuleRefSchema,
} from './curriculum.contract';

// ─── Перечисления (зеркало Prisma enum) ───────────────────────────────────

export const ArticleStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']);
export const ArticleLevelSchema = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
export const ArticleTagSchema = z.enum([
    'THEORY',
    'COMPONENT',
    'EXAMPLE',
    'ALGORITHM',
    'STRUCTURE',
    'ARCHITECTURE',
    'PATTERNS',
]);
export const NoteTypeSchema = z.enum(['INFO', 'WARNING', 'ERROR']);
export const TextFormatSchema = z.enum(['HTML', 'MARKDOWN']);

export type ArticleStatus = z.infer<typeof ArticleStatusSchema>;
export type ArticleLevel = z.infer<typeof ArticleLevelSchema>;
export type ArticleTag = z.infer<typeof ArticleTagSchema>;
export type NoteType = z.infer<typeof NoteTypeSchema>;
export type TextFormat = z.infer<typeof TextFormatSchema>;

// ─── Блоки контента ──────────────────────────────────────────────────────
// Бекенд валидирует через class-transformer discriminator + forbidNonWhitelisted:
// в теле запроса только { type, data }. Клиентский key для track добавляется
// отдельно (withBlockKeys) и в payload не попадает — см. article-payload.mapper.

export const TextBlockDataSchema = z.object({
    format: TextFormatSchema,
    content: z.string(),
});

export const CodeBlockDataSchema = z.object({
    code: z.string(),
    language: z.string(),
    filename: nullable(z.string()),
});

export const NoteBlockDataSchema = z.object({
    text: z.string(),
    noteType: NoteTypeSchema,
});

/** ComplexityBlockDataDto: description — `@IsNotEmpty()`, т.е. ОБЯЗАТЕЛЕН (форма считала его опциональным → 400) */
export const ComplexityBlockDataSchema = z.object({
    time: z.string(),
    space: z.string(),
    description: z.string(),
});

export const ImageBlockDataSchema = z.object({
    url: z.string(),
    alt: z.string(),
    caption: nullable(z.string()),
});

export const FeatureItemSchema = z.object({
    title: z.string(),
    description: z.string(),
});

/** FeaturesBlockDataDto: sectionTitle — `@IsNotEmpty()` */
export const FeaturesBlockDataSchema = z.object({
    sectionTitle: z.string(),
    items: z.array(FeatureItemSchema),
});

export const ArticleBlockSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('TEXT'), data: TextBlockDataSchema }),
    z.object({ type: z.literal('CODE'), data: CodeBlockDataSchema }),
    z.object({ type: z.literal('NOTE'), data: NoteBlockDataSchema }),
    z.object({ type: z.literal('COMPLEXITY'), data: ComplexityBlockDataSchema }),
    z.object({ type: z.literal('IMAGE'), data: ImageBlockDataSchema }),
    z.object({ type: z.literal('FEATURES'), data: FeaturesBlockDataSchema }),
]);

export type TextBlockData = z.infer<typeof TextBlockDataSchema>;
export type CodeBlockData = z.infer<typeof CodeBlockDataSchema>;
export type NoteBlockData = z.infer<typeof NoteBlockDataSchema>;
export type ComplexityBlockData = z.infer<typeof ComplexityBlockDataSchema>;
export type ImageBlockData = z.infer<typeof ImageBlockDataSchema>;
export type FeatureItem = z.infer<typeof FeatureItemSchema>;
export type FeaturesBlockData = z.infer<typeof FeaturesBlockDataSchema>;
export type ArticleBlock = z.infer<typeof ArticleBlockSchema>;
export type ArticleBlockType = ArticleBlock['type'];

// ─── Статья ──────────────────────────────────────────────────────────────

export const CoverImageSchema = z.object({
    url: z.string(),
    alt: z.string(),
    caption: nullable(z.string()),
});

export const SeoMetadataSchema = z.object({
    description: nullable(z.string()),
    keywords: z.array(z.string()).default([]),
});

export const ArticleSchema = z.object({
    id: IdSchema,
    title: z.string(),
    slug: z.string(),
    leadText: z.string(),
    description: z.string(),
    problemId: nullable(z.string()),
    authorId: IdSchema,
    categoryId: IdSchema,
    tags: z.array(ArticleTagSchema),
    status: ArticleStatusSchema,
    level: ArticleLevelSchema,
    coverImage: nullable(CoverImageSchema),
    readingTimeMinutes: z.number().int().nonnegative(),
    seo: SeoMetadataSchema.default({ description: null, keywords: [] }),
    blocks: z.array(ArticleBlockSchema),
    /**
     * Код статьи боковой панели (Гл-08) — пара kind + kindNumber; code вычисляет сервер.
     * Все четыре поля null — статья без кода (вне панели и силлабуса).
     */
    kind: nullable(ArticleKindSchema),
    kindNumber: nullable(z.number().int()),
    priority: nullable(ArticlePrioritySchema),
    code: nullable(z.string()),
    createdAt: IsoDateSchema,
    updatedAt: IsoDateSchema,
});

/**
 * GET /articles/:id: статья + её уроки и вычисленные модули. Ответы POST/PATCH — без них,
 * поэтому это отдельная схема. default([]) — совместимость со старым бекендом.
 */
export const ArticleDetailSchema = ArticleSchema.extend({
    lessons: z.array(ArticleLessonRefSchema).default([]),
    modules: z.array(ModuleRefSchema).default([]),
});

/**
 * Проекция списка (ArticleListItem на бекенде): БЕЗ blocks и description —
 * иначе GET /articles?limit=100 отдавал сотни МБ. Валидировать список полной
 * ArticleSchema нельзя: каждый ответ был бы нарушением контракта.
 */
export const ArticleListItemSchema = ArticleSchema.omit({ blocks: true, description: true });

export const ArticleListResponseSchema = z.object({
    items: z.array(ArticleListItemSchema),
    total: z.number().int().nonnegative(),
});

export type CoverImage = z.infer<typeof CoverImageSchema>;
export type SeoMetadata = z.infer<typeof SeoMetadataSchema>;
export type Article = z.infer<typeof ArticleSchema>;
export type ArticleDetail = z.infer<typeof ArticleDetailSchema>;
export type ArticleListItem = z.infer<typeof ArticleListItemSchema>;
export type ArticleListResponse = z.infer<typeof ArticleListResponseSchema>;

// ─── Исходящие DTO (только типы: валидирует бекенд, клиент собирает их маппером) ──

/** pagination-query.dto.ts: limit 1–100 (по умолчанию 10), offset 0–10 000 (защита БД от OFFSET-DoS) */
export const ARTICLES_PAGE_LIMIT = { MIN: 1, MAX: 100, DEFAULT: 10, MAX_OFFSET: 10_000 } as const;

/** Лимиты create-article.dto.ts — для Validators.maxLength в форме, чтобы 400 ловился до запроса */
export const ARTICLE_LIMITS = {
    TITLE: 255,
    SLUG: 255,
    LEAD_TEXT: 2000,
    DESCRIPTION: 50_000,
    PROBLEM_ID: 100,
    IMAGE_ALT: 500,
    IMAGE_CAPTION: 500,
    SEO_DESCRIPTION: 500,
    SEO_KEYWORDS: 20,
    SEO_KEYWORD: 50,
    BLOCKS: 100,
    TEXT_CONTENT: 50_000,
    CODE: 50_000,
    CODE_LANGUAGE: 100,
    CODE_FILENAME: 255,
    NOTE_TEXT: 5000,
    COMPLEXITY_VALUE: 100,
    COMPLEXITY_DESCRIPTION: 50_000,
    FEATURE_TITLE: 255,
    FEATURE_DESCRIPTION: 2000,
    READING_TIME_MIN: 1,
} as const;

export interface GetArticlesQueryDto {
    status?: ArticleStatus;
    categoryId?: string;
    limit?: number;
    offset?: number;
}

/**
 * `undefined` — «не трогать» (PATCH), `null` — «очистить»: бекенд принимает null для
 * problemId и coverImage (`@IsOptional()` + `toJsonInput(null)` в репозитории).
 */
export interface CreateArticleDto {
    title: string;
    slug: string;
    leadText: string;
    description: string;
    problemId?: string | null;
    categoryId: string;
    tags: ArticleTag[];
    status: ArticleStatus;
    level: ArticleLevel;
    coverImage?: { url: string; alt: string; caption?: string } | null;
    readingTimeMinutes: number;
    seo: { description?: string; keywords: string[] };
    blocks: ArticleBlockPayload[];
    /** Код статьи задаётся парой; null у обоих — «убрать код» (статья выпадет из силлабуса) */
    kind?: ArticleKind | null;
    kindNumber?: number | null;
    priority?: ArticlePriority | null;
}

export type UpdateArticleDto = Partial<CreateArticleDto>;

/** Блок в теле запроса: `null` из формы превращается в отсутствие ключа */
export type ArticleBlockPayload = {
    [K in ArticleBlock as K['type']]: { type: K['type']; data: StripNull<K['data']> };
}[ArticleBlockType];

/** Nullable-поля ответа становятся опциональными полями запроса (`@IsOptional()` на бекенде) */
type StripNull<T> = { [P in keyof T as null extends T[P] ? never : P]: T[P] } & {
    [P in keyof T as null extends T[P] ? P : never]?: Exclude<T[P], null>;
};

/** Ключ для track: бекенд не отдаёт id блоков, индекс + тип стабильны в пределах ответа */
export function withBlockKeys(blocks: readonly ArticleBlock[]): (ArticleBlock & { key: string })[] {
    return blocks.map((block, index) => ({ ...block, key: `${block.type}-${index}` }));
}
