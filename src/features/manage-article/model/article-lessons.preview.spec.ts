import { describe, expect, it } from 'vitest';

import { CourseSkeleton } from '@shared/api/contracts';

import { resolveArticleLessons } from './article-lessons.preview';

const lesson = (
    sequenceOrder: number,
    sectionId: string | null,
): CourseSkeleton['unsectionedLessons'][number] => ({
    id: `lesson-${sequenceOrder}`,
    sequenceOrder,
    title: `Урок ${sequenceOrder}`,
    description: null,
    durationSeconds: 0,
    isFree: true,
    hasCodeEditor: false,
    sectionId,
    block: null,
    isReady: true,
    articles: [],
});

const course: CourseSkeleton = {
    id: 'course',
    slug: 'modern-angular',
    title: 'Современный Angular',
    description: '',
    isPublished: false,
    sections: [
        {
            id: 'signals',
            title: 'Signals',
            slug: 'signals',
            orderIndex: 2,
            moduleNumber: '02',
            lessonFrom: 23,
            lessonTo: 34,
            lessons: [lesson(28, 'signals'), lesson(32, 'signals')],
        },
    ],
    unsectionedLessons: [lesson(200, null)],
};

describe('resolveArticleLessons', () => {
    it('номера → уроки и модули из скелета (Гл-10: 32 и 79)', () => {
        const result = resolveArticleLessons([32, 79], course);
        expect(result.items).toEqual([
            { number: 32, lessonId: 'lesson-32', title: 'Урок 32', module: '02 · Signals' },
            { number: 79, lessonId: null, title: null, module: null },
        ]);
        expect(result.lessonIds).toEqual(['lesson-32']);
        expect(result.missing).toEqual([79]);
    });

    it('урок без модуля найден, но без подписи модуля', () => {
        expect(resolveArticleLessons([200], course).items[0]).toMatchObject({
            lessonId: 'lesson-200',
            module: null,
        });
    });

    it('курс ещё не загружен — все номера «не найдены»', () => {
        expect(resolveArticleLessons([28], null).missing).toEqual([28]);
    });
});
