import { FormGroup, NonNullableFormBuilder, ValidatorFn, Validators } from '@angular/forms';

import {
    ARTICLE_LIMITS,
    ArticleBlockType,
    CodeBlockData,
    ComplexityBlockData,
    FeatureItem,
    FeaturesBlockData,
    ImageBlockData,
    NoteBlockData,
    NoteType,
    TextBlockData,
    TextFormat,
} from '@shared/api/contracts';

import {
    BlockFormGroup,
    CodeBlockForm,
    ComplexityBlockForm,
    FeatureItemForm,
    FeaturesBlockForm,
    ImageBlockForm,
    NoteBlockForm,
    TextBlockForm,
} from './manage-article.types';

/**
 * Валидаторы — зеркало create-article.dto.ts (class-validator): невалидный блок
 * подсвечивается в форме, а не возвращается 400-кой после «Сохранить».
 */
const required = (max: number): ValidatorFn[] => [Validators.required, Validators.maxLength(max)];
const optional = (max: number): ValidatorFn[] => [Validators.maxLength(max)];

/** URL в IMAGE-блоке: бекенд проверяет @IsUrl() — минимальная клиентская проверка схемы */
const URL_PATTERN = /^https?:\/\/\S+$/i;

/** Значения по умолчанию для нового блока */
const DEFAULTS = {
    TEXT_FORMAT: 'MARKDOWN',
    CODE_LANGUAGE: 'TYPESCRIPT',
    NOTE_TYPE: 'INFO',
    COMPLEXITY_TIME: 'O(1)',
    COMPLEXITY_SPACE: 'O(N)',
} as const satisfies { TEXT_FORMAT: TextFormat; NOTE_TYPE: NoteType } & Record<string, string>;

export function createFeatureItemForm(
    fb: NonNullableFormBuilder,
    initialData?: Partial<FeatureItem>,
): FormGroup<FeatureItemForm> {
    return fb.group<FeatureItemForm>({
        title: fb.control(initialData?.title ?? '', required(ARTICLE_LIMITS.FEATURE_TITLE)),
        description: fb.control(
            initialData?.description ?? '',
            required(ARTICLE_LIMITS.FEATURE_DESCRIPTION),
        ),
    });
}

export function createBlockGroup(
    fb: NonNullableFormBuilder,
    type: ArticleBlockType,
    initialData?: unknown,
): FormGroup<BlockFormGroup> {
    return fb.group<BlockFormGroup>({
        type: fb.control(type),
        data: createBlockData(fb, type, initialData),
    });
}

/**
 * initialData приходит уже провалидированным Zod-схемой ответа (ArticleSchema), поэтому
 * сужение `as Partial<…>` здесь безопасно: тип блока и тип данных согласованы дискриминатором.
 */
function createBlockData(
    fb: NonNullableFormBuilder,
    type: ArticleBlockType,
    initialData: unknown,
): FormGroup {
    switch (type) {
        case 'TEXT': {
            const data = (initialData ?? {}) as Partial<TextBlockData>;
            return fb.group<TextBlockForm>({
                format: fb.control<string>(data.format ?? DEFAULTS.TEXT_FORMAT),
                content: fb.control(data.content ?? '', required(ARTICLE_LIMITS.TEXT_CONTENT)),
            });
        }

        case 'CODE': {
            const data = (initialData ?? {}) as Partial<CodeBlockData>;
            return fb.group<CodeBlockForm>({
                code: fb.control(data.code ?? '', required(ARTICLE_LIMITS.CODE)),
                language: fb.control(
                    data.language ?? DEFAULTS.CODE_LANGUAGE,
                    required(ARTICLE_LIMITS.CODE_LANGUAGE),
                ),
                filename: fb.control(data.filename ?? '', optional(ARTICLE_LIMITS.CODE_FILENAME)),
            });
        }

        case 'NOTE': {
            const data = (initialData ?? {}) as Partial<NoteBlockData>;
            return fb.group<NoteBlockForm>({
                text: fb.control(data.text ?? '', required(ARTICLE_LIMITS.NOTE_TEXT)),
                noteType: fb.control<string>(data.noteType ?? DEFAULTS.NOTE_TYPE, [
                    Validators.required,
                ]),
            });
        }

        case 'COMPLEXITY': {
            const data = (initialData ?? {}) as Partial<ComplexityBlockData>;
            return fb.group<ComplexityBlockForm>({
                time: fb.control(
                    data.time ?? DEFAULTS.COMPLEXITY_TIME,
                    required(ARTICLE_LIMITS.COMPLEXITY_VALUE),
                ),
                space: fb.control(
                    data.space ?? DEFAULTS.COMPLEXITY_SPACE,
                    required(ARTICLE_LIMITS.COMPLEXITY_VALUE),
                ),
                // B8: на бекенде @IsNotEmpty() — БЫЛО необязательным, сохранение статьи падало 400
                description: fb.control(
                    data.description ?? '',
                    required(ARTICLE_LIMITS.COMPLEXITY_DESCRIPTION),
                ),
            });
        }

        case 'IMAGE': {
            const data = (initialData ?? {}) as Partial<ImageBlockData>;
            return fb.group<ImageBlockForm>({
                url: fb.control(data.url ?? '', [
                    Validators.required,
                    Validators.pattern(URL_PATTERN),
                ]),
                alt: fb.control(data.alt ?? '', required(ARTICLE_LIMITS.IMAGE_ALT)),
                caption: fb.control<string | null>(
                    data.caption ?? null,
                    optional(ARTICLE_LIMITS.IMAGE_CAPTION),
                ),
            });
        }

        case 'FEATURES': {
            const data = (initialData ?? {}) as Partial<FeaturesBlockData>;
            const items = data.items?.length ? data.items : [{ title: '', description: '' }];
            return fb.group<FeaturesBlockForm>({
                // B8: @IsNotEmpty() @MaxLength(255)
                sectionTitle: fb.control<string | null>(
                    data.sectionTitle ?? '',
                    required(ARTICLE_LIMITS.FEATURE_TITLE),
                ),
                items: fb.array(items.map((item) => createFeatureItemForm(fb, item))),
            });
        }
    }
}
