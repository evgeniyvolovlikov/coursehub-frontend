import { CourseSkeletonSection, formatModuleNumber } from '../../api/contracts';
import type { TranslateFn } from '../../i18n';

/**
 * Предпросмотр правил силлабуса «урок → модуль» в админке. Источник правды — сервер:
 * PUT /courses/:id/module-ranges проверяет то же самое и вернёт 400 со списком нарушений.
 * Клиентская копия правил нужна только для мгновенной подсказки в форме, поэтому русские
 * тексты словаря (curriculum.ranges.*) совпадают с findModuleRangeProblems бекенда.
 */

export interface ModuleRangeDraft {
    sectionId: string;
    title: string;
    orderIndex: number;
    lessonFrom: number;
    lessonTo: number;
}

const FIRST_LESSON_NUMBER = 1;

const isPositiveInteger = (value: number): boolean =>
    Number.isInteger(value) && value >= FIRST_LESSON_NUMBER;

/** Есть ли у курса модули: хотя бы у одной секции задан диапазон */
export function hasModuleRanges(sections: readonly CourseSkeletonSection[]): boolean {
    return sections.some((section) => section.lessonFrom !== null && section.lessonTo !== null);
}

/**
 * Модуль урока по номеру — та же формула, что resolveModule на сервере.
 * Для формы урока: показать, в какой модуль попадёт урок, до сохранения.
 */
export function resolveSectionForLesson(
    lessonNumber: number,
    sections: readonly CourseSkeletonSection[],
): CourseSkeletonSection | null {
    if (!isPositiveInteger(lessonNumber)) return null;
    return (
        sections.find(
            (section) =>
                section.lessonFrom !== null &&
                section.lessonTo !== null &&
                lessonNumber >= section.lessonFrom &&
                lessonNumber <= section.lessonTo,
        ) ?? null
    );
}

/** «Модуль 02 · Signals» — подпись модуля в админке и на странице курса */
export function moduleLabel(
    section: Pick<CourseSkeletonSection, 'orderIndex' | 'title'>,
    translate: TranslateFn,
): string {
    return translate('curriculum.module', {
        number: formatModuleNumber(section.orderIndex),
        title: section.title,
    });
}

/**
 * Все нарушения разом (1:1 с бекендом): границы ≥ 1 и from ≤ to, уникальный порядок модулей,
 * порядок модулей совпадает с порядком уроков, диапазоны встык с урока 1, без пересечений
 * и дыр; при coverUpTo — каждый существующий урок попадает в модуль.
 */
export function findModuleRangeProblems(
    ranges: readonly ModuleRangeDraft[],
    translate: TranslateFn,
    options: { coverUpTo?: number } = {},
): string[] {
    const problems: string[] = [];
    const t = translate;
    const moduleName = (range: ModuleRangeDraft): string =>
        t('curriculum.ranges.module', { number: formatModuleNumber(range.orderIndex) });

    for (const range of ranges) {
        const module = moduleName(range);
        if (!isPositiveInteger(range.lessonFrom) || !isPositiveInteger(range.lessonTo)) {
            problems.push(t('curriculum.ranges.notInteger', { module }));
        } else if (range.lessonFrom > range.lessonTo) {
            problems.push(
                t('curriculum.ranges.reversed', {
                    module,
                    from: range.lessonFrom,
                    to: range.lessonTo,
                }),
            );
        }
    }

    const seenOrder = new Set<number>();
    for (const range of ranges) {
        if (seenOrder.has(range.orderIndex)) {
            problems.push(
                t('curriculum.ranges.duplicateOrder', {
                    number: formatModuleNumber(range.orderIndex),
                }),
            );
        }
        seenOrder.add(range.orderIndex);
    }

    if (problems.length > 0) return problems;

    const byLessons = [...ranges].sort((a, b) => a.lessonFrom - b.lessonFrom);
    let expectedFrom = FIRST_LESSON_NUMBER;
    let previous: ModuleRangeDraft | undefined;

    for (const range of byLessons) {
        const module = moduleName(range);

        if (previous && range.orderIndex < previous.orderIndex) {
            problems.push(
                t('curriculum.ranges.orderMismatch', {
                    module,
                    from: range.lessonFrom,
                    to: range.lessonTo,
                    previous: formatModuleNumber(previous.orderIndex),
                }),
            );
        }

        if (range.lessonFrom < expectedFrom) {
            problems.push(
                t('curriculum.ranges.overlap', {
                    module,
                    from: range.lessonFrom,
                    to: Math.min(range.lessonTo, expectedFrom - 1),
                }),
            );
        } else if (range.lessonFrom > expectedFrom) {
            problems.push(
                t('curriculum.ranges.gap', { from: expectedFrom, to: range.lessonFrom - 1 }),
            );
        }

        expectedFrom = Math.max(expectedFrom, range.lessonTo + 1);
        previous = range;
    }

    const { coverUpTo } = options;
    if (coverUpTo !== undefined && coverUpTo >= expectedFrom) {
        problems.push(
            byLessons.length === 0
                ? t('curriculum.ranges.notSet', { to: coverUpTo })
                : t('curriculum.ranges.gap', { from: expectedFrom, to: coverUpTo }),
        );
    }

    return problems;
}
