import {
    FormArray,
    FormGroup,
    NonNullableFormBuilder,
    ValidatorFn,
    Validators,
} from '@angular/forms';

import {
    ARTICLE_LIMITS,
    ArticleBlock,
    ArticleLevel,
    ArticleStatus,
    ArticleTag,
    SLUG_PATTERN,
} from '@shared/api/contracts';

import { createBlockGroup } from './article-blocks-form.factory';
import { articleCodeValidator } from './article-code.form';
import { ArticleFormModel, BlockFormGroup } from './manage-article.types';

const required = (max: number): ValidatorFn[] => [Validators.required, Validators.maxLength(max)];
const optional = (max: number): ValidatorFn[] => [Validators.maxLength(max)];

/** Массив: не больше max элементов (@ArrayMaxSize) */
const maxItems =
    (max: number): ValidatorFn =>
    (control) =>
        Array.isArray(control.value) && control.value.length > max
            ? { maxItems: { max, actual: control.value.length } }
            : null;

/** Каждый элемент массива строк не длиннее max (@MaxLength(max, { each: true })) */
const maxItemLength =
    (max: number): ValidatorFn =>
    (control) =>
        Array.isArray(control.value) &&
        control.value.some((item: unknown) => typeof item === 'string' && item.length > max)
            ? { maxItemLength: { max } }
            : null;

const DEFAULT_STATUS: ArticleStatus = 'PUBLISHED';
const DEFAULT_LEVEL: ArticleLevel = 'BEGINNER';

/**
 * Зеркало create-article.dto.ts. БЫЛО: только required — slug с пробелами/кириллицей,
 * 21-е ключевое слово или 101-й блок проходили форму и падали 400 на сервере.
 */
export function createInitialArticleForm(fb: NonNullableFormBuilder): FormGroup<ArticleFormModel> {
    return fb.group({
        problemId: fb.control<string | null>(null, optional(ARTICLE_LIMITS.PROBLEM_ID)),
        readingTimeMinutes: fb.control<number>(ARTICLE_LIMITS.READING_TIME_MIN, [
            Validators.required,
            Validators.min(ARTICLE_LIMITS.READING_TIME_MIN),
        ]),

        title: fb.control('', required(ARTICLE_LIMITS.TITLE)),
        slug: fb.control('', [...required(ARTICLE_LIMITS.SLUG), Validators.pattern(SLUG_PATTERN)]),
        categoryId: fb.control('', [Validators.required]),

        status: fb.control<ArticleStatus>(DEFAULT_STATUS, [Validators.required]),
        level: fb.control<ArticleLevel>(DEFAULT_LEVEL, [Validators.required]),

        leadText: fb.control('', required(ARTICLE_LIMITS.LEAD_TEXT)),
        description: fb.control('', required(ARTICLE_LIMITS.DESCRIPTION)),

        // Обложка необязательна (coverImage @IsOptional на бекенде; маппер шлёт null без url).
        // БЫЛО: url и alt required — черновики статей из seed без обложки нельзя было сохранить
        coverImage: fb.group({
            url: fb.control(''),
            alt: fb.control('', optional(ARTICLE_LIMITS.IMAGE_ALT)),
            caption: fb.control<string | null>(null, optional(ARTICLE_LIMITS.IMAGE_CAPTION)),
        }),

        tags: fb.control<ArticleTag[]>([]),

        seo: fb.group({
            description: fb.control<string | null>(null, optional(ARTICLE_LIMITS.SEO_DESCRIPTION)),
            keywords: fb.control<string[]>(
                [],
                [maxItems(ARTICLE_LIMITS.SEO_KEYWORDS), maxItemLength(ARTICLE_LIMITS.SEO_KEYWORD)],
            ),
        }),

        blocks: fb.array<FormGroup<BlockFormGroup>>([], [maxItems(ARTICLE_LIMITS.BLOCKS)]),

        code: fb.group(
            {
                kind: fb.control<string | null>(null),
                kindNumber: fb.control(''),
                priority: fb.control<string | null>(null),
                lessons: fb.control(''),
            },
            { validators: [articleCodeValidator] },
        ),
    });
}

export function populateArticleBlocks(
    fb: NonNullableFormBuilder,
    blocksFormArray: FormArray<FormGroup<BlockFormGroup>>,
    blocks: readonly ArticleBlock[],
): void {
    blocksFormArray.clear();
    blocks.forEach((block) => blocksFormArray.push(createBlockGroup(fb, block.type, block.data)));
}
