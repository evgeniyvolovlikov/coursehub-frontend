import * as z from 'zod';

import { ArticleSchema } from '../contracts/article.contract';
import { type ArticleKind, formatArticleCode } from '../contracts/curriculum.contract';
import { demoProfile } from './demo-session';

export const LinkedArticleSchema = z.object({
    article: ArticleSchema,
    lessonIds: z.array(z.uuid()),
});
export type LinkedArticle = z.infer<typeof LinkedArticleSchema>;

const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const categoryId = uuid(501);
export const sectionId = uuid(500);
const date = '2026-01-01T00:00:00.000Z';

interface ArticleSeed {
    readonly id: number;
    readonly kind: ArticleKind;
    readonly number: number;
    readonly lesson: number;
    readonly title: string;
    readonly text: string;
    readonly slug: string;
}

/** Связи задаются только с уроками. Модули вычисляет DemoArticles по диапазонам. */
const seeds: readonly ArticleSeed[] = [
    {
        id: 601,
        kind: 'GLOSSARY',
        number: 1,
        lesson: 301,
        title: 'Название термина 1',
        text: 'Здесь будет определение и пояснение термина.',
        slug: 'demo-gl-1',
    },
    {
        id: 602,
        kind: 'GLOSSARY',
        number: 2,
        lesson: 303,
        title: 'Название термина 2',
        text: 'Здесь будет определение второго термина.',
        slug: 'demo-gl-2',
    },
    {
        id: 603,
        kind: 'CHEATSHEET',
        number: 1,
        lesson: 302,
        title: 'Название шпаргалки',
        text: 'Здесь будет краткая памятка по материалам урока.',
        slug: 'demo-cheatsheet-1',
    },
    {
        id: 604,
        kind: 'ALGORITHM',
        number: 1,
        lesson: 303,
        title: 'Название алгоритма',
        text: 'Здесь будет последовательность шагов решения.',
        slug: 'demo-algorithm-1',
    },
    {
        id: 605,
        kind: 'INTERVIEW_TASK',
        number: 1,
        lesson: 304,
        title: 'Название задачи',
        text: 'Здесь будет условие задачи и описание решения.',
        slug: 'demo-task-1',
    },
];

export function seedDemoArticles(): LinkedArticle[] {
    return seeds.map((seed) => ({
        lessonIds: [uuid(seed.lesson)],
        article: ArticleSchema.parse({
            id: uuid(seed.id),
            title: seed.title,
            slug: seed.slug,
            leadText: seed.text,
            description: seed.text,
            authorId: demoProfile('author').userId,
            categoryId,
            tags: ['THEORY'],
            status: 'PUBLISHED',
            level: 'BEGINNER',
            readingTimeMinutes: 1,
            kind: seed.kind,
            kindNumber: seed.number,
            code: formatArticleCode({ kind: seed.kind, kindNumber: seed.number }),
            blocks: [{ type: 'TEXT', data: { format: 'MARKDOWN', content: seed.text } }],
            createdAt: date,
            updatedAt: date,
        }),
    }));
}
