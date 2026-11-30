import { FormGroup } from '@angular/forms';

import {
    ArticleBlockPayload,
    ArticleBlockType,
    CreateArticleDto,
    NoteTypeSchema,
    TextFormatSchema,
} from '@shared/api/contracts';

import { toArticleCodePayload } from './article-code.form';
import { ArticleFormModel } from './manage-article.types';

/** '' и null из формы → undefined: ключ не попадёт в JSON, @IsOptional() на бекенде пропустит */
const optional = (value: string | null | undefined): string | undefined => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
};

/**
 * Явный маппер форма → DTO (Anti-corruption layer на выходе).
 *
 * БЫЛО: `{ ...raw, ... } as CreateArticleDto`. Каст скрывал, что в теле уходили
 * `seo.description: null`, `coverImage.caption: null`, `problemId: ''`→undefined только
 * на верхнем уровне, и любые будущие поля формы. При forbidNonWhitelisted на бекенде
 * лишнее поле = 400, при этом TS молчал.
 */
export function toArticlePayload(form: FormGroup<ArticleFormModel>): CreateArticleDto {
    const raw = form.getRawValue();

    const coverUrl = optional(raw.coverImage.url);

    return {
        title: raw.title.trim(),
        slug: raw.slug.trim(),
        leadText: raw.leadText.trim(),
        description: raw.description.trim(),
        // null, а не undefined: в PATCH undefined = «не менять», и очистить поле было бы нельзя
        problemId: optional(raw.problemId) ?? null,
        categoryId: raw.categoryId,
        tags: raw.tags,
        status: raw.status,
        level: raw.level,
        readingTimeMinutes: Math.max(1, Math.round(Number(raw.readingTimeMinutes)) || 1),
        coverImage: coverUrl
            ? {
                  url: coverUrl,
                  // alt @IsNotEmpty: без подписи берём заголовок статьи
                  alt: raw.coverImage.alt.trim() || raw.title.trim(),
                  caption: optional(raw.coverImage.caption),
              }
            : null,
        seo: {
            description: optional(raw.seo.description),
            keywords: raw.seo.keywords,
        },
        blocks: raw.blocks.map((block) => toBlockPayload(block.type, block.data)),
        // Уроки статьи сюда не входят: они уходят отдельным PUT /articles/:id/lessons
        ...toArticleCodePayload(raw.code),
    };
}

/**
 * Данные блока из FormGroup нетипизированы (FormGroup без генерика в BlockFormGroup),
 * поэтому сужение по `type` делается здесь, в одном месте. Enum-поля проверяются теми же
 * Zod-схемами, что и ответы API: невалидное значение из формы упадёт здесь, а не 400-кой.
 */
function toBlockPayload(
    type: ArticleBlockType,
    data: Record<string, unknown>,
): ArticleBlockPayload {
    const str = (key: string): string => String(data[key] ?? '');
    const opt = (key: string): string | undefined => optional(data[key] as string | null);

    switch (type) {
        case 'TEXT':
            return {
                type,
                data: { format: TextFormatSchema.parse(data['format']), content: str('content') },
            };
        case 'CODE':
            return {
                type,
                data: { code: str('code'), language: str('language'), filename: opt('filename') },
            };
        case 'NOTE':
            return {
                type,
                data: { text: str('text'), noteType: NoteTypeSchema.parse(data['noteType']) },
            };
        case 'COMPLEXITY':
            return {
                type,
                data: { time: str('time'), space: str('space'), description: str('description') },
            };
        case 'IMAGE':
            return { type, data: { url: str('url'), alt: str('alt'), caption: opt('caption') } };
        case 'FEATURES':
            return {
                type,
                data: {
                    sectionTitle: str('sectionTitle'),
                    items: (data['items'] as { title: string; description: string }[]).map(
                        (item) => ({
                            title: item.title.trim(),
                            description: item.description.trim(),
                        }),
                    ),
                },
            };
    }
}
