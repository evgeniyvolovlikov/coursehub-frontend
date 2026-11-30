import { beforeEach, describe, expect, it } from 'vitest';

import { testTranslate } from '../../../testing/translate';
import { CourseSkeletonSection } from '../../api/contracts';
import type { TranslateFn } from '../../i18n';
import {
    ModuleRangeDraft,
    findModuleRangeProblems,
    hasModuleRanges,
    moduleLabel,
    resolveSectionForLesson,
} from './module-ranges';

const range = (orderIndex: number, lessonFrom: number, lessonTo: number): ModuleRangeDraft => ({
    sectionId: `s-${orderIndex}`,
    title: `Модуль ${orderIndex}`,
    orderIndex,
    lessonFrom,
    lessonTo,
});

const section = (
    orderIndex: number,
    lessonFrom: number | null,
    lessonTo: number | null,
): CourseSkeletonSection => ({
    id: `s-${orderIndex}`,
    title: orderIndex === 2 ? 'Signals' : `Секция ${orderIndex}`,
    slug: `s${orderIndex}`,
    orderIndex,
    moduleNumber: lessonFrom === null ? null : String(orderIndex).padStart(2, '0'),
    lessonFrom,
    lessonTo,
    lessons: [],
});

let t: TranslateFn;

beforeEach(() => {
    t = testTranslate();
});

describe('findModuleRangeProblems (копия правил бекенда)', () => {
    it('модули силлабуса 00–02 встык — без замечаний', () => {
        expect(
            findModuleRangeProblems([range(0, 1, 8), range(1, 9, 22), range(2, 23, 34)], t),
        ).toEqual([]);
    });

    it('дыра и пересечение', () => {
        expect(findModuleRangeProblems([range(0, 1, 8), range(1, 10, 22)], t)).toEqual([
            'Уроки 9–9 не входят ни в один модуль.',
        ]);
        expect(findModuleRangeProblems([range(0, 1, 10), range(1, 9, 22)], t)).toEqual([
            'Модуль 01: уроки 9–10 уже входят в другой модуль.',
        ]);
    });

    it('перевёрнутый диапазон и дубль порядка — сразу, без дальнейших проверок', () => {
        expect(findModuleRangeProblems([range(0, 8, 1), range(0, 9, 22)], t)).toEqual([
            'Модуль 00: начало диапазона (8) больше конца (1).',
            'Порядковый номер модуля 00 встречается дважды.',
        ]);
    });

    it('порядок модулей должен совпадать с порядком уроков', () => {
        expect(findModuleRangeProblems([range(1, 1, 8), range(0, 9, 22)], t)).toEqual([
            'Модуль 00 (уроки 9–22) стоит раньше модуля 01, но содержит более поздние уроки.',
        ]);
    });

    it('coverUpTo: каждый созданный урок обязан попасть в модуль', () => {
        expect(findModuleRangeProblems([range(0, 1, 8)], t, { coverUpTo: 10 })).toEqual([
            'Уроки 9–10 не входят ни в один модуль.',
        ]);
        expect(findModuleRangeProblems([], t, { coverUpTo: 3 })).toEqual([
            'Диапазоны модулей не заданы, а в курсе есть уроки до 3.',
        ]);
    });
});

describe('модуль урока по номеру', () => {
    const sections = [
        section(0, 1, 8),
        section(1, 9, 22),
        section(2, 23, 34),
        section(3, null, null),
    ];

    it('урок 28 → 02 · Signals, границы включительно', () => {
        expect(resolveSectionForLesson(28, sections)?.id).toBe('s-2');
        expect(resolveSectionForLesson(23, sections)?.id).toBe('s-2');
        expect(resolveSectionForLesson(22, sections)?.id).toBe('s-1');
        expect(moduleLabel(sections[2]!, t)).toBe('Модуль 02 · Signals');
    });

    it('вне модулей, ноль и дробь — null', () => {
        expect(resolveSectionForLesson(35, sections)).toBeNull();
        expect(resolveSectionForLesson(0, sections)).toBeNull();
        expect(resolveSectionForLesson(2.5, sections)).toBeNull();
    });

    it('legacy-курс без диапазонов', () => {
        expect(hasModuleRanges([section(0, null, null)])).toBe(false);
        expect(hasModuleRanges(sections)).toBe(true);
    });
});
