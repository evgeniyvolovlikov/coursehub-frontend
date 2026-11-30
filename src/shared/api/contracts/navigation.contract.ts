import * as z from 'zod';

import { ArticleTagSchema } from './article.contract';
import { IdSchema, nullable } from './common.contract';

// ─── Дерево (GET /api/articles/navigation-tree): только PUBLISHED, первый тег ──

export const NavigationArticleSchema = z.object({
    id: IdSchema,
    title: z.string(),
    slug: z.string(),
    tag: nullable(ArticleTagSchema),
});

/**
 * ⚠ navigation-tree.entity.ts НЕ отдаёт orderIndex (порядок задаёт ORDER BY orderIndex).
 * Поле оставлено nullable на случай аддитивного расширения ответа; до тех пор админка
 * показывает позицию в списке, а не реальный orderIndex из БД — см. AUDIT.md (B5).
 */
export const NavigationCategorySchema = z.object({
    id: IdSchema,
    title: z.string(),
    orderIndex: nullable(z.number().int()),
    children: z.array(NavigationArticleSchema),
});

export const NavigationSectionSchema = z.object({
    id: IdSchema,
    title: z.string(),
    orderIndex: nullable(z.number().int()),
    items: z.array(NavigationCategorySchema),
});

export const NavigationTreeSchema = z.array(NavigationSectionSchema);

/**
 * Ответы мутаций POST/PATCH /api/navigation/* — SectionEntity / CategoryEntity из
 * navigation.entity.ts (плоские, + createdAt/updatedAt, которые фронту не нужны и
 * отбрасываются Zod). Фронтовый тип create «NavigationSection с items» был неверным.
 */
export const NavSectionEntitySchema = z.object({
    id: IdSchema,
    title: z.string(),
    orderIndex: z.number().int(),
});

export const NavCategoryEntitySchema = z.object({
    id: IdSchema,
    title: z.string(),
    orderIndex: z.number().int(),
    sectionId: IdSchema,
});

export type NavigationArticle = z.infer<typeof NavigationArticleSchema>;
export type NavigationCategory = z.infer<typeof NavigationCategorySchema>;
export type NavigationSection = z.infer<typeof NavigationSectionSchema>;
export type SectionEntity = z.infer<typeof NavSectionEntitySchema>;
export type CategoryEntity = z.infer<typeof NavCategoryEntitySchema>;

export interface CreateSectionDto {
    title: string;
    orderIndex?: number;
}
export type UpdateSectionDto = Partial<CreateSectionDto>;

export interface CreateCategoryDto {
    title: string;
    sectionId: string;
    orderIndex?: number;
}
export type UpdateCategoryDto = Partial<CreateCategoryDto>;
