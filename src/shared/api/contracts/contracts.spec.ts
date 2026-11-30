import { describe, expect, it } from 'vitest';

import {
    articleDetailResponse,
    articleListResponse,
    articleResponse,
    courseCoverageResponse,
    courseProgressResponse,
    courseSkeletonResponse,
    lessonDetailResponse,
    lessonPanelResponse,
    moduleSkeletonResponse,
    navigationTreeResponse,
    omit,
    profileResponse,
    replaceModuleRangesResponse,
    uuid,
} from '../../../testing/fixtures/api-responses';
import {
    ArticleDetailSchema,
    ArticleListResponseSchema,
    ArticleSchema,
    CourseArticleCoverageSchema,
    CourseProgressStatsSchema,
    CourseSkeletonSchema,
    LessonDetailSchema,
    LessonPanelArticlesSchema,
    NavigationTreeSchema,
    ReplaceModuleRangesResultSchema,
    SLUG_PATTERN,
    UserProfileSchema,
    compareArticleCodes,
    formatArticleCode,
    formatModuleNumber,
} from './index';

/**
 * Anti-corruption layer: каждый ответ бекенда должен проходить свою схему,
 * а нарушения контракта — ловиться ДО попадания в стор.
 */
describe('Контракт API (Zod-схемы)', () => {
    describe('принимает ответы бекенда', () => {
        it.each([
            ['GET /courses/:slug', CourseSkeletonSchema, courseSkeletonResponse],
            ['GET /courses/:slug/lessons/:id', LessonDetailSchema, lessonDetailResponse],
            ['GET /courses/:slug/progress', CourseProgressStatsSchema, courseProgressResponse],
            ['GET /articles/:id', ArticleSchema, articleResponse],
            ['GET /articles', ArticleListResponseSchema, articleListResponse],
            ['GET /articles/navigation-tree', NavigationTreeSchema, navigationTreeResponse],
            ['GET /profile/me', UserProfileSchema, profileResponse],
            ['GET /courses/:slug (модули)', CourseSkeletonSchema, moduleSkeletonResponse],
            ['GET /articles/:id (уроки статьи)', ArticleDetailSchema, articleDetailResponse],
            [
                'GET /courses/:slug/lessons/:id/articles',
                LessonPanelArticlesSchema,
                lessonPanelResponse,
            ],
            [
                'GET /courses/:slug/article-coverage',
                CourseArticleCoverageSchema,
                courseCoverageResponse,
            ],
            [
                'PUT /courses/:id/module-ranges',
                ReplaceModuleRangesResultSchema,
                replaceModuleRangesResponse,
            ],
        ] as const)('%s', (_endpoint, schema, response) => {
            const result = schema.safeParse(response);
            // issues в сообщении: при падении сразу видно, какое поле разошлось
            expect(result.success, JSON.stringify(result.error?.issues, null, 2)).toBe(true);
        });
    });

    describe('нормализация null/undefined', () => {
        it('отсутствующий ключ и null приводятся к null (CODE.filename, IMAGE.caption)', () => {
            const { blocks } = ArticleSchema.parse(articleResponse);
            const code = blocks.find((block) => block.type === 'CODE');
            const image = blocks.find((block) => block.type === 'IMAGE');

            expect(code?.type === 'CODE' && code.data.filename).toBeNull();
            expect(image?.type === 'IMAGE' && image.data.caption).toBeNull();
        });

        it('tag в дереве навигации: есть → строка, нет ключа → null', () => {
            const [section] = NavigationTreeSchema.parse(navigationTreeResponse);
            const [first, second] = section!.items[0]!.children;
            expect(first?.tag).toBe('THEORY');
            expect(second?.tag).toBeNull();
        });

        it('скелет без unsectionedLessons (старый бекенд) → пустой массив', () => {
            const legacy = omit(courseSkeletonResponse, 'unsectionedLessons');
            expect(CourseSkeletonSchema.parse(legacy).unsectionedLessons).toEqual([]);
        });

        it('isCompleted отсутствует у гостя → undefined, а не false', () => {
            const [lesson] = courseSkeletonResponse.sections[0]!.lessons;
            const guestLesson = omit(lesson!, 'isCompleted');
            const skeleton = {
                ...courseSkeletonResponse,
                sections: [{ ...courseSkeletonResponse.sections[0]!, lessons: [guestLesson] }],
            };
            const parsed = CourseSkeletonSchema.parse(skeleton);
            expect(parsed.sections[0]!.lessons[0]!.isCompleted).toBeUndefined();
        });
    });

    describe('ловит нарушения контракта', () => {
        it('B1: элемент списка — не полная статья (нет blocks/description)', () => {
            const [listItem] = articleListResponse.items;
            expect(ArticleSchema.safeParse(listItem).success).toBe(false);
        });

        it('неизвестный тип блока статьи', () => {
            const broken = {
                ...articleResponse,
                blocks: [{ type: 'VIDEO', data: { url: 'x' } }],
            };
            expect(ArticleSchema.safeParse(broken).success).toBe(false);
        });

        it('K1: дискриминатор блока урока — только TEXT', () => {
            const broken = {
                ...lessonDetailResponse,
                block: { type: 'MARKDOWN', data: { format: 'MARKDOWN', content: 'x' } },
            };
            expect(LessonDetailSchema.safeParse(broken).success).toBe(false);
        });

        it('id не UUID (ParseUUIDPipe на бекенде)', () => {
            expect(
                LessonDetailSchema.safeParse({ ...lessonDetailResponse, id: 'lesson-1' }).success,
            ).toBe(false);
        });

        it('дата не в ISO-формате', () => {
            expect(
                UserProfileSchema.safeParse({ ...profileResponse, createdAt: '01.10.2026' })
                    .success,
            ).toBe(false);
        });

        it('неизвестная роль пользователя', () => {
            expect(
                UserProfileSchema.safeParse({ ...profileResponse, role: 'MODERATOR' }).success,
            ).toBe(false);
        });

        it('лишние поля не ломают разбор и отбрасываются (аддитивные изменения бекенда)', () => {
            const parsed = UserProfileSchema.parse({ ...profileResponse, email: 'x@y.z' });
            expect(parsed).not.toHaveProperty('email');
            expect(parsed.id).toBe(uuid(500));
        });
    });

    describe('SLUG_PATTERN = @Matches в DTO бекенда (B6)', () => {
        it.each(['frontend', 'signals_basics', 'a-b_c', 'v2'])('принимает «%s»', (slug) => {
            expect(SLUG_PATTERN.test(slug)).toBe(true);
        });

        it.each(['-abc', 'abc-', 'a--b', 'a_-b', 'Abc', 'а-б', 'a b', ''])(
            'отклоняет «%s»',
            (slug) => {
                expect(SLUG_PATTERN.test(slug)).toBe(false);
            },
        );
    });

    describe('связь «Статья → Урок → Модуль»', () => {
        it('старый бекенд без полей модулей и статей: null и пустые списки', () => {
            const parsed = CourseSkeletonSchema.parse(courseSkeletonResponse);
            const [section] = parsed.sections;
            expect(section?.moduleNumber).toBeNull();
            expect(section?.lessonFrom).toBeNull();
            expect(section?.lessons[0]?.articles).toEqual([]);

            const article = ArticleDetailSchema.parse(articleResponse);
            expect(article.code).toBeNull();
            expect(article.kind).toBeNull();
            expect(article.lessons).toEqual([]);
            expect(article.modules).toEqual([]);
        });

        it('урок 28: «Гл-08 · Зд-20», у черновика для студента виден только код', () => {
            const parsed = CourseSkeletonSchema.parse(moduleSkeletonResponse);
            const [lesson] = parsed.sections[0]!.lessons;
            expect(lesson?.articles.map((ref) => ref.code)).toEqual(['Гл-08', 'Зд-20']);
            expect(lesson?.articles[1]).toMatchObject({ published: false, id: null, title: null });
            expect(parsed.sections[0]?.moduleNumber).toBe('02');
        });

        it('неизвестный тип статьи и scope панели — нарушение контракта', () => {
            const brokenKind = {
                ...lessonPanelResponse,
                items: [{ ...lessonPanelResponse.items[0]!, kind: 'VIDEO' }],
            };
            expect(LessonPanelArticlesSchema.safeParse(brokenKind).success).toBe(false);
            expect(
                LessonPanelArticlesSchema.safeParse({ ...lessonPanelResponse, scope: 'course' })
                    .success,
            ).toBe(false);
        });

        it('итог обзорной таблицы — уникальные статьи (74), сумма по модулям отдельно (84)', () => {
            const { totals } = CourseArticleCoverageSchema.parse(courseCoverageResponse);
            expect(totals.articles).toBe(74);
            expect(totals.articlesAcrossModules).toBe(84);
        });

        it('formatArticleCode и formatModuleNumber совпадают с бекендом', () => {
            expect(formatArticleCode({ kind: 'GLOSSARY', kindNumber: 8 })).toBe('Гл-08');
            expect(formatArticleCode({ kind: 'INTERVIEW_TASK', kindNumber: 20 })).toBe('Зд-20');
            expect(formatModuleNumber(2)).toBe('02');
            expect(formatModuleNumber(15)).toBe('15');
        });

        it('порядок кодов как в «Плане статей»: Гл → Шп → Ал → Зд, внутри типа — по номеру', () => {
            const codes = [
                { kind: 'INTERVIEW_TASK', kindNumber: 3 },
                { kind: 'GLOSSARY', kindNumber: 10 },
                { kind: 'ALGORITHM', kindNumber: 1 },
                { kind: 'GLOSSARY', kindNumber: 2 },
                { kind: 'CHEATSHEET', kindNumber: 4 },
            ] as const;
            expect([...codes].sort(compareArticleCodes).map(formatArticleCode)).toEqual([
                'Гл-02',
                'Гл-10',
                'Шп-04',
                'Ал-01',
                'Зд-03',
            ]);
        });
    });
});
