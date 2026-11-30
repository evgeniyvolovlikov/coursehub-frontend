import {
    ARTICLE_KINDS,
    ARTICLE_KIND_LABEL_KEY,
    ARTICLE_KIND_PREFIX,
    ArticleBlockType,
} from '@shared/api/contracts';
import type { TranslateFn } from '@shared/i18n';
import { SelectOption } from '@shared/ui/select';

/** label — ключ словаря: компонент переводит через translateLabels */
export const STATUS_OPTIONS: readonly SelectOption[] = [
    { value: 'DRAFT', label: 'articleForm.status.DRAFT' },
    { value: 'PUBLISHED', label: 'articleForm.status.PUBLISHED' },
    { value: 'ARCHIVED', label: 'articleForm.status.ARCHIVED' },
];

/** Уровни — термины, как и в бейдже статьи: не переводятся */
export const LEVEL_OPTIONS: SelectOption[] = [
    { value: 'BEGINNER', label: 'Beginner' },
    { value: 'INTERMEDIATE', label: 'Intermediate' },
    { value: 'ADVANCED', label: 'Advanced' },
];

/** label — ключ словаря */
export const AVAILABLE_BLOCKS: readonly { type: ArticleBlockType; label: string }[] = [
    { type: 'TEXT', label: 'articleForm.blockType.TEXT' },
    { type: 'CODE', label: 'articleForm.blockType.CODE' },
    { type: 'NOTE', label: 'articleForm.blockType.NOTE' },
    { type: 'COMPLEXITY', label: 'articleForm.blockType.COMPLEXITY' },
    { type: 'IMAGE', label: 'articleForm.blockType.IMAGE' },
    { type: 'FEATURES', label: 'articleForm.blockType.FEATURES' },
];

/** Тип статьи боковой панели: «Гл · Глоссарий»; префикс кода не переводится */
export function articleKindOptions(translate: TranslateFn): SelectOption[] {
    return ARTICLE_KINDS.map((kind) => ({
        value: kind,
        label: translate('articleForm.code.kindOption', {
            prefix: ARTICLE_KIND_PREFIX[kind],
            label: translate(ARTICLE_KIND_LABEL_KEY[kind]),
        }),
    }));
}

/** label — ключ словаря */
export const ARTICLE_PRIORITY_OPTIONS: readonly SelectOption[] = [
    { value: 'P1', label: 'articleForm.priority.P1' },
    { value: 'P2', label: 'articleForm.priority.P2' },
    { value: 'P3', label: 'articleForm.priority.P3' },
];
