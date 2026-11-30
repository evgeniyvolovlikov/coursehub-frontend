import {
    AbstractControl,
    FormControl,
    FormGroup,
    ValidationErrors,
    ValidatorFn,
} from '@angular/forms';

import { parseLessonNumbers } from '@entities/curriculum';

import {
    ARTICLE_KINDS,
    ARTICLE_KIND_NUMBER,
    ARTICLE_LESSONS_MAX,
    ARTICLE_PRIORITIES,
    ArticleKind,
    ArticlePriority,
    CreateArticleDto,
} from '@shared/api/contracts';

/**
 * Код статьи боковой панели (Гл-08) и её уроки в редакторе статьи.
 *
 * Модуля в форме нет: модули статьи сервер вычисляет по номерам её уроков.
 * Уроки задаются сквозными номерами («28» или «12–14, 28») — как в колонке «Уроки»
 * плана статей; в id уроков их переводит редактор по скелету курса.
 */
export interface ArticleCodeForm {
    /** null — статья без кода */
    kind: FormControl<string | null>;
    /** '' или целое 1..99 строкой: app-input отдаёт строку */
    kindNumber: FormControl<string>;
    priority: FormControl<string | null>;
    lessons: FormControl<string>;
}

export type ArticleCodeFormValue = ReturnType<FormGroup<ArticleCodeForm>['getRawValue']>;

const isKind = (value: string | null): value is ArticleKind =>
    value !== null && (ARTICLE_KINDS as readonly string[]).includes(value);

const isPriority = (value: string | null): value is ArticlePriority =>
    value !== null && (ARTICLE_PRIORITIES as readonly string[]).includes(value);

/** Номер внутри типа или null; NaN — введено не целое число */
function parseKindNumber(value: string): number | null {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** Ошибки группы «Код статьи»: ключ словаря и параметры текста */
export const ARTICLE_CODE_ERRORS = {
    codeIncomplete: { key: 'articleForm.errors.codeIncomplete' },
    kindNumberRange: {
        key: 'articleForm.errors.kindNumberRange',
        params: { min: ARTICLE_KIND_NUMBER.MIN, max: ARTICLE_KIND_NUMBER.MAX },
    },
    lessonsInvalid: { key: 'articleForm.errors.lessonsInvalid' },
    lessonsRequired: { key: 'articleForm.errors.lessonsRequired' },
    lessonsTooMany: {
        key: 'articleForm.errors.lessonsTooMany',
        params: { max: ARTICLE_LESSONS_MAX },
    },
} as const satisfies Record<string, { key: string; params?: Record<string, number> }>;

export type ArticleCodeErrorKey = keyof typeof ARTICLE_CODE_ERRORS;

/**
 * Правила бекенда (resolveArticleCode, SetArticleLessonsDto, CodedArticleRequiresLesson)
 * до запроса — чтобы 400 ловился в форме.
 */
export const articleCodeValidator: ValidatorFn = (
    control: AbstractControl,
): ValidationErrors | null => {
    const value = (control as FormGroup<ArticleCodeForm>).getRawValue();
    const errors: Partial<Record<ArticleCodeErrorKey, true>> = {};

    const kind = isKind(value.kind) ? value.kind : null;
    const kindNumber = parseKindNumber(value.kindNumber);
    const { numbers, invalid } = parseLessonNumbers(value.lessons);

    if ((kind === null) !== (kindNumber === null)) errors.codeIncomplete = true;
    if (
        kindNumber !== null &&
        (Number.isNaN(kindNumber) ||
            kindNumber < ARTICLE_KIND_NUMBER.MIN ||
            kindNumber > ARTICLE_KIND_NUMBER.MAX)
    ) {
        errors.kindNumberRange = true;
    }
    if (invalid.length > 0) errors.lessonsInvalid = true;
    if (kind !== null && numbers.length === 0 && invalid.length === 0) {
        errors.lessonsRequired = true;
    }
    if (numbers.length > ARTICLE_LESSONS_MAX) errors.lessonsTooMany = true;

    return Object.keys(errors).length > 0 ? errors : null;
};

/** Поля кода в теле POST/PATCH: null у пары — «убрать код» */
export function toArticleCodePayload(
    value: ArticleCodeFormValue,
): Pick<CreateArticleDto, 'kind' | 'kindNumber' | 'priority'> {
    const kind = isKind(value.kind) ? value.kind : null;
    const kindNumber = parseKindNumber(value.kindNumber);
    const hasCode = kind !== null && kindNumber !== null && !Number.isNaN(kindNumber);

    return {
        kind: hasCode ? kind : null,
        kindNumber: hasCode ? kindNumber : null,
        // Приоритет без кода смысла не имеет («План статей» приоритизирует статьи панели)
        priority: hasCode && isPriority(value.priority) ? value.priority : null,
    };
}

/** Сквозные номера уроков статьи из поля формы */
export function lessonNumbersOf(value: ArticleCodeFormValue): number[] {
    return parseLessonNumbers(value.lessons).numbers;
}
