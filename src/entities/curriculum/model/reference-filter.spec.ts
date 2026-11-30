import { describe, expect, it } from 'vitest';

import {
    ArticleKind,
    CatalogArticle,
    CourseArticleCatalog,
    ModuleRef,
} from '@shared/api/contracts';

import {
    DEFAULT_REFERENCE_FILTER,
    ReferenceContext,
    ReferenceFilter,
    applyReferenceFilter,
    availableScopes,
    fromReferenceQueryParams,
    matchesSearch,
    moduleOfLesson,
    normalizeSearch,
    toReferenceQueryParams,
    widerScope,
} from './reference-filter';

const module = (
    id: string,
    number: string,
    title: string,
    from: number,
    to: number,
): ModuleRef => ({
    id,
    number,
    title,
    lessonFrom: from,
    lessonTo: to,
});

const M01 = module('m01', '01', 'Компоненты и шаблоны', 9, 22);
const M02 = module('m02', '02', 'Signals', 23, 34);
const M06 = module('m06', '06', 'HTTP и контракты API', 70, 81);

const article = (
    code: string,
    kind: ArticleKind,
    title: string,
    lessons: number[],
    moduleIds: string[],
): CatalogArticle => ({
    id: `id-${code}`,
    slug: code.toLowerCase(),
    title,
    code,
    kind,
    kindNumber: Number(code.slice(3)),
    priority: 'P1',
    status: 'PUBLISHED',
    lessons,
    moduleIds,
});

const catalog: CourseArticleCatalog = {
    courseId: 'course',
    courseSlug: 'modern-angular',
    modules: [M01, M02, M06],
    items: [
        article(
            'Гл-02',
            'GLOSSARY',
            'Control flow: @if, @for, @switch, @let',
            [12, 13, 14],
            ['m01'],
        ),
        article('Гл-08', 'GLOSSARY', 'linkedSignal', [28], ['m02']),
        article('Гл-10', 'GLOSSARY', 'resource и httpResource', [32, 79], ['m02', 'm06']),
        article('Ал-01', 'ALGORITHM', 'O-нотация на примерах фронтенда', [13], ['m01']),
        article('Зд-20', 'INTERVIEW_TASK', 'Пагинация на сигналах', [28], ['m02']),
    ],
};

/** В приложении sectionId урока приходит со скелетом курса; в тесте — по диапазонам фикстуры */
const sectionOf = (lessonNumber: number | null): string | null =>
    lessonNumber === null
        ? null
        : (catalog.modules.find((m) => lessonNumber >= m.lessonFrom && lessonNumber <= m.lessonTo)
              ?.id ?? null);

const at = (lessonNumber: number | null): ReferenceContext => ({
    lessonNumber,
    module: moduleOfLesson(catalog, sectionOf(lessonNumber)),
});

const filter = (patch: Partial<ReferenceFilter> = {}): ReferenceFilter => ({
    ...DEFAULT_REFERENCE_FILTER,
    ...patch,
});

const codes = (result: ReturnType<typeof applyReferenceFilter>): string[] =>
    result.groups.flatMap((group) => group.items.map((item) => item.code));

describe('область фильтра', () => {
    it('урок 28: статьи урока', () => {
        const result = applyReferenceFilter(catalog, filter(), at(28));
        expect(result.scope).toBe('lesson');
        expect(result.fallbackToModule).toBe(false);
        expect(codes(result)).toEqual(['Гл-08', 'Зд-20']);
    });

    it('урок 31 без статей: статьи его модуля 02 (правило «Плана статей»)', () => {
        const result = applyReferenceFilter(catalog, filter(), at(31));
        expect(result.scope).toBe('module');
        expect(result.fallbackToModule).toBe(true);
        expect(codes(result)).toEqual(['Гл-08', 'Гл-10', 'Зд-20']);
    });

    it('модуль: статья из двух модулей видна в обоих', () => {
        expect(codes(applyReferenceFilter(catalog, filter({ scope: 'module' }), at(79)))).toEqual([
            'Гл-10',
        ]);
    });

    it('курс: группы по модулю первого урока, пустые модули скрыты', () => {
        const result = applyReferenceFilter(catalog, filter({ scope: 'course' }), at(28));
        expect(result.groups.map((g) => [g.module?.number, g.items.map((i) => i.code)])).toEqual([
            ['01', ['Гл-02', 'Ал-01']],
            ['02', ['Гл-08', 'Гл-10', 'Зд-20']],
        ]);
        expect(result.total).toBe(5);
    });

    it('без урока (вне страницы курса) доступен только «Курс»', () => {
        expect(availableScopes(at(null))).toEqual(['course']);
        expect(applyReferenceFilter(catalog, filter(), at(null)).scope).toBe('course');
        expect(widerScope('lesson', at(28))).toBe('module');
        expect(widerScope('module', at(28))).toBe('course');
        expect(widerScope('course', at(28))).toBeNull();
    });
});

describe('типы и поиск', () => {
    it('чипы считают статьи области с учётом поиска, но без фильтра типов', () => {
        const result = applyReferenceFilter(
            catalog,
            filter({ scope: 'course', kinds: ['INTERVIEW_TASK'] }),
            at(28),
        );
        expect(codes(result)).toEqual(['Зд-20']);
        expect(result.kindCounts).toEqual({
            GLOSSARY: 3,
            CHEATSHEET: 0,
            ALGORITHM: 1,
            INTERVIEW_TASK: 1,
        });
    });

    it('поиск по коду в любом написании и по названию', () => {
        const gl08 = catalog.items[1]!;
        for (const query of [
            'Гл-08',
            'гл08',
            'ГЛ 8',
            'gl08',
            'гл',
            '8',
            '08',
            'linked',
            'SIGNAL',
        ]) {
            expect({ query, found: matchesSearch(gl08, query) }).toEqual({ query, found: true });
        }
        expect(matchesSearch(gl08, 'зд')).toBe(false);
        expect(matchesSearch(gl08, '80')).toBe(false);
        expect(normalizeSearch('  Ёлка - 2 ')).toBe('елка2');
    });

    it('ничего не нашлось — пустые группы и предложение расширить область', () => {
        const result = applyReferenceFilter(catalog, filter({ query: 'httpResource' }), at(28));
        expect(result.groups).toEqual([]);
        expect(result.total).toBe(0);
        expect(widerScope(result.scope, at(28))).toBe('module');
    });
});

describe('фильтр в адресе страницы', () => {
    const read =
        (params: Record<string, string>) =>
        (name: string): string | null =>
            params[name] ?? null;

    it('туда и обратно', () => {
        const value = filter({
            scope: 'module',
            kinds: ['INTERVIEW_TASK', 'GLOSSARY'],
            query: ' Signal ',
        });
        const params = toReferenceQueryParams(value);
        expect(params).toEqual({ ref: 'module', kinds: 'gl,zd', q: 'Signal' });
        expect(
            fromReferenceQueryParams(read({ ref: 'module', kinds: 'gl,zd', q: 'Signal' })),
        ).toEqual({
            scope: 'module',
            kinds: ['GLOSSARY', 'INTERVIEW_TASK'],
            query: 'Signal',
        });
    });

    it('закрытый справочник убирает все параметры; без ref — закрыт', () => {
        expect(toReferenceQueryParams(null)).toEqual({ ref: null, kinds: null, q: null });
        expect(fromReferenceQueryParams(read({ kinds: 'gl' }))).toBeNull();
    });

    it('мусор в параметрах игнорируется', () => {
        expect(fromReferenceQueryParams(read({ ref: 'all', kinds: 'gl,xx,gl' }))).toEqual({
            scope: 'lesson',
            kinds: ['GLOSSARY'],
            query: '',
        });
    });
});
