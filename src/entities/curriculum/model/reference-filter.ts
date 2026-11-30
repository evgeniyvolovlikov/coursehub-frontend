import {
    ARTICLE_KINDS,
    ArticleKind,
    CatalogArticle,
    CourseArticleCatalog,
    ModuleRef,
} from '@shared/api/contracts';

/**
 * Фильтр справочника: область (урок / модуль / курс), типы статей и поиск.
 * Чистые функции над каталогом курса: статей десятки, поэтому всё считается на клиенте.
 * Модули статей и уроков — из ответа сервера (moduleIds, диапазоны модулей), клиент их
 * не вычисляет заново и не хранит.
 */

export type ReferenceScope = 'lesson' | 'module' | 'course';

export const REFERENCE_SCOPES: readonly ReferenceScope[] = ['lesson', 'module', 'course'];

export interface ReferenceFilter {
    scope: ReferenceScope;
    /** Пусто — все типы */
    kinds: ArticleKind[];
    query: string;
}

export const DEFAULT_REFERENCE_FILTER: ReferenceFilter = { scope: 'lesson', kinds: [], query: '' };

/** Где сейчас студент: урок страницы курса и его модуль */
export interface ReferenceContext {
    lessonNumber: number | null;
    module: ModuleRef | null;
}

export interface ReferenceGroup {
    /** null — без группировки (области «Урок» и «Модуль») */
    module: ModuleRef | null;
    items: CatalogArticle[];
}

export interface ReferenceResult {
    /** Область, которая реально показана (см. fallbackToModule) */
    scope: ReferenceScope;
    /**
     * У урока нет своих статей — показаны статьи его модуля. Правило «Плана статей
     * боковой панели»; срабатывает, только если в уроке нет статей вовсе, а не после фильтра.
     */
    fallbackToModule: boolean;
    groups: ReferenceGroup[];
    total: number;
    /** Сколько статей каждого типа в области с учётом поиска — числа на чипах */
    kindCounts: Record<ArticleKind, number>;
}

/**
 * Модуль урока — тот, что сервер записал уроку (sectionId скелета курса): клиент не
 * пересчитывает модуль по номеру и диапазонам, правило живёт только на сервере.
 */
export function moduleOfLesson(
    catalog: CourseArticleCatalog,
    sectionId: string | null,
): ModuleRef | null {
    if (sectionId === null) return null;
    return catalog.modules.find((module) => module.id === sectionId) ?? null;
}

// ─── Поиск ────────────────────────────────────────────────────────────────

/** Латинские префиксы кодов: «gl08» ищет «Гл-08» */
const LATIN_PREFIX: Readonly<Record<string, string>> = { gl: 'гл', shp: 'шп', al: 'ал', zd: 'зд' };

/** Регистр, «ё», пробелы, дефисы и точки не важны: «Гл-08» = «гл 08» = «гл08» */
export function normalizeSearch(text: string): string {
    const compact = text
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/[\s\-–—_.·]+/g, '');
    const latin = /^(gl|shp|al|zd)(\d+)$/.exec(compact);
    return latin ? `${LATIN_PREFIX[latin[1] as string]}${latin[2]}` : compact;
}

/** Варианты кода для поиска: «гл08» и «гл8» (номер без ведущего нуля) */
function codeKeys(article: CatalogArticle): string[] {
    const code = normalizeSearch(article.code);
    const short = code.replace(/^(\D+)0+(\d)/, '$1$2');
    return code === short ? [code] : [code, short];
}

export function matchesSearch(article: CatalogArticle, query: string): boolean {
    const needle = normalizeSearch(query);
    if (!needle) return true;
    // Только цифры — номер внутри типа: «8» и «08» находят Гл-08, Шп-08, Ал-08
    if (/^\d+$/.test(needle) && article.kindNumber === Number(needle)) return true;
    if (codeKeys(article).some((key) => key.startsWith(needle))) return true;
    return normalizeSearch(article.title).includes(needle);
}

// ─── Область ──────────────────────────────────────────────────────────────

export function isInScope(
    article: CatalogArticle,
    scope: ReferenceScope,
    context: ReferenceContext,
): boolean {
    switch (scope) {
        case 'lesson':
            return context.lessonNumber !== null && article.lessons.includes(context.lessonNumber);
        case 'module':
            return context.module !== null && article.moduleIds.includes(context.module.id);
        case 'course':
            return true;
    }
}

/** Какие области доступны: без урока нет «Урока», без модуля — «Модуля» */
export function availableScopes(context: ReferenceContext): ReferenceScope[] {
    return REFERENCE_SCOPES.filter(
        (scope) =>
            scope === 'course' ||
            (scope === 'lesson' && context.lessonNumber !== null) ||
            (scope === 'module' && context.module !== null),
    );
}

/** Следующая, более широкая область: «ничего не нашлось — искать шире» */
export function widerScope(
    scope: ReferenceScope,
    context: ReferenceContext,
): ReferenceScope | null {
    const available = availableScopes(context);
    const index = REFERENCE_SCOPES.indexOf(scope);
    return REFERENCE_SCOPES.slice(index + 1).find((next) => available.includes(next)) ?? null;
}

const emptyCounts = (): Record<ArticleKind, number> =>
    Object.fromEntries(ARTICLE_KINDS.map((kind) => [kind, 0])) as Record<ArticleKind, number>;

/**
 * Применить фильтр. В области «Курс» статьи группируются по модулю первого урока:
 * статья из модулей 02 и 06 стоит в 02, где она впервые встречается.
 */
export function applyReferenceFilter(
    catalog: CourseArticleCatalog,
    filter: ReferenceFilter,
    context: ReferenceContext,
): ReferenceResult {
    let scope: ReferenceScope = availableScopes(context).includes(filter.scope)
        ? filter.scope
        : 'course';

    const lessonIsEmpty =
        scope === 'lesson' && !catalog.items.some((item) => isInScope(item, 'lesson', context));
    const fallbackToModule = lessonIsEmpty && context.module !== null;
    if (fallbackToModule) scope = 'module';

    const searched = catalog.items.filter(
        (item) => isInScope(item, scope, context) && matchesSearch(item, filter.query),
    );

    const kindCounts = emptyCounts();
    searched.forEach((item) => (kindCounts[item.kind] += 1));

    const kinds = new Set(filter.kinds);
    const items = kinds.size > 0 ? searched.filter((item) => kinds.has(item.kind)) : searched;

    const groups: ReferenceGroup[] =
        scope === 'course'
            ? catalog.modules
                  .map((module) => ({
                      module,
                      items: items.filter((item) => item.moduleIds[0] === module.id),
                  }))
                  .filter((group) => group.items.length > 0)
            : items.length > 0
              ? [{ module: null, items }]
              : [];

    return { scope, fallbackToModule, groups, total: items.length, kindCounts };
}

// ─── Адрес страницы ──────────────────────────────────────────────────────

/** Короткие ключи типов в URL: ?kinds=gl,zd */
const KIND_PARAM: Readonly<Record<ArticleKind, string>> = {
    GLOSSARY: 'gl',
    CHEATSHEET: 'shp',
    ALGORITHM: 'al',
    INTERVIEW_TASK: 'zd',
};

export const REFERENCE_QUERY_PARAMS = { SCOPE: 'ref', KINDS: 'kinds', QUERY: 'q' } as const;

export type ReferenceQueryParams = Record<
    (typeof REFERENCE_QUERY_PARAMS)[keyof typeof REFERENCE_QUERY_PARAMS],
    string | null
>;

/**
 * Фильтр в query-параметры. ref есть — справочник открыт (ссылкой можно поделиться);
 * null у ключа — удалить параметр из адреса.
 */
export function toReferenceQueryParams(filter: ReferenceFilter | null): ReferenceQueryParams {
    if (!filter) return { ref: null, kinds: null, q: null };
    const kinds = ARTICLE_KINDS.filter((kind) => filter.kinds.includes(kind)).map(
        (kind) => KIND_PARAM[kind],
    );
    const query = filter.query.trim();
    return {
        ref: filter.scope,
        kinds: kinds.length > 0 ? kinds.join(',') : null,
        q: query ? query : null,
    };
}

/** null — в адресе нет ref: справочник закрыт. Мусор в параметрах игнорируется */
export function fromReferenceQueryParams(
    get: (name: string) => string | null,
): ReferenceFilter | null {
    const scope = get(REFERENCE_QUERY_PARAMS.SCOPE);
    if (scope === null) return null;

    const byParam = new Map(ARTICLE_KINDS.map((kind) => [KIND_PARAM[kind], kind] as const));
    const kinds = (get(REFERENCE_QUERY_PARAMS.KINDS) ?? '')
        .split(',')
        .flatMap((key) => byParam.get(key.trim()) ?? []);

    return {
        scope: (REFERENCE_SCOPES as readonly string[]).includes(scope)
            ? (scope as ReferenceScope)
            : DEFAULT_REFERENCE_FILTER.scope,
        kinds: [...new Set(kinds)],
        query: get(REFERENCE_QUERY_PARAMS.QUERY) ?? '',
    };
}
