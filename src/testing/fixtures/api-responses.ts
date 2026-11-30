/**
 * Копия объекта без указанных ключей. Вместо `const { a: _a, ...rest } = obj`:
 * такой rest-деструктуринг ловит noUnusedLocals, а ключ должен ОТСУТСТВОВАТЬ, а не быть undefined.
 */
export function omit<T extends object, K extends keyof T>(source: T, ...keys: K[]): Omit<T, K> {
    // Partial: strict-режим запрещает delete обязательного свойства
    const copy: Partial<T> = { ...source };
    for (const key of keys) delete copy[key];
    return copy as Omit<T, K>;
}

/** Валидный UUID v4 по номеру: z.uuid() проверяет версию и вариант */
export const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const CREATED = '2026-10-01T09:00:00.000Z';
const UPDATED = '2026-10-10T18:30:00.000Z';

// ─── Курс ───────────────────────────────────────────────────────────────

/** GET /api/courses/:slug — авторизованный пользователь без доступа к платному */
export const courseSkeletonResponse = {
    id: uuid(1),
    slug: 'frontend',
    title: 'Angular от А до Я',
    description: 'Фундаментальный курс',
    isPublished: true,
    sections: [
        {
            id: uuid(10),
            title: 'Основы',
            slug: 'basics',
            orderIndex: 0,
            lessons: [
                {
                    id: uuid(100),
                    sectionId: uuid(10),
                    sequenceOrder: 1,
                    title: 'Введение',
                    description: null,
                    durationSeconds: 600,
                    isFree: true,
                    hasCodeEditor: false,
                    block: { type: 'TEXT', data: { format: 'MARKDOWN', content: '# Привет' } },
                    isCompleted: true,
                },
                {
                    id: uuid(101),
                    sectionId: uuid(10),
                    sequenceOrder: 2,
                    title: 'Сигналы',
                    description: 'Платный урок',
                    durationSeconds: 1200,
                    isFree: false,
                    hasCodeEditor: true,
                    // hidePaidContent: без доступа контент платного урока скрыт
                    block: null,
                    isCompleted: false,
                },
            ],
        },
    ],
    unsectionedLessons: [
        {
            id: uuid(102),
            sectionId: null,
            sequenceOrder: 3,
            title: 'Урок без секции',
            description: null,
            durationSeconds: 300,
            isFree: true,
            hasCodeEditor: false,
            block: null,
            isCompleted: false,
        },
    ],
};

/** GET /api/courses/:slug/lessons/:lessonId */
export const lessonDetailResponse = {
    id: uuid(100),
    courseId: uuid(1),
    sectionId: uuid(10),
    sequenceOrder: 1,
    title: 'Введение',
    description: null,
    videoUrl: 'https://cdn.example.com/intro.m3u8',
    durationSeconds: 600,
    isFree: true,
    hasCodeEditor: false,
    block: { type: 'TEXT', data: { format: 'HTML', content: '<p>Привет</p>' } },
    isCompleted: true,
};

/** GET /api/courses/:slug/progress */
export const courseProgressResponse = {
    courseId: uuid(1),
    courseSlug: 'frontend',
    courseTitle: 'Angular от А до Я',
    totalLessons: 3,
    completedLessons: 1,
    percentage: 33,
};

// ─── Статьи ─────────────────────────────────────────────────────────────

/** GET /api/articles/:id — полная статья со всеми типами блоков */
export const articleResponse = {
    id: uuid(200),
    slug: 'signals_basics',
    title: 'Сигналы',
    leadText: 'Коротко о сигналах',
    description: 'Полное описание',
    problemId: null,
    authorId: uuid(900),
    categoryId: uuid(300),
    tags: ['THEORY', 'EXAMPLE'],
    status: 'PUBLISHED',
    level: 'BEGINNER',
    coverImage: { url: 'https://cdn.example.com/cover.png', alt: 'Обложка', caption: null },
    readingTimeMinutes: 7,
    seo: { description: null, keywords: ['angular', 'signals'] },
    blocks: [
        { type: 'TEXT', data: { format: 'MARKDOWN', content: '## Заголовок' } },
        // filename необязателен и отсутствует вовсе (class-transformer опускает undefined)
        { type: 'CODE', data: { code: 'signal(0)', language: 'TYPESCRIPT' } },
        { type: 'NOTE', data: { text: 'Важно', noteType: 'WARNING' } },
        { type: 'COMPLEXITY', data: { time: 'O(1)', space: 'O(1)', description: 'Константа' } },
        { type: 'IMAGE', data: { url: 'https://cdn.example.com/a.png', alt: 'Схема' } },
        {
            type: 'FEATURES',
            data: { sectionTitle: 'Плюсы', items: [{ title: 'Быстро', description: 'Очень' }] },
        },
    ],
    createdAt: CREATED,
    updatedAt: UPDATED,
};

/** GET /api/articles — проекция ArticleListItem: БЕЗ blocks и description */
export const articleListResponse = {
    items: [omit(articleResponse, 'blocks', 'description')],
    total: 1,
};

/** GET /api/articles/navigation-tree — orderIndex не отдаётся, tag — только если есть теги */
export const navigationTreeResponse = [
    {
        id: uuid(400),
        title: 'Angular',
        items: [
            {
                id: uuid(300),
                title: 'Реактивность',
                children: [
                    { id: uuid(200), title: 'Сигналы', slug: 'signals_basics', tag: 'THEORY' },
                    { id: uuid(201), title: 'RxJS', slug: 'rxjs' },
                ],
            },
        ],
    },
];

// ─── Связь «Статья → Урок → Модуль» (curriculum.controller.ts) ─────────

const signalsModule = {
    id: uuid(10),
    number: '02',
    title: 'Signals',
    lessonFrom: 23,
    lessonTo: 34,
};

/** Колонка «Статьи»: опубликованная статья и черновик (для студента — только код) */
export const lessonArticleCodes = [
    {
        code: 'Гл-08',
        kind: 'GLOSSARY',
        kindNumber: 8,
        published: true,
        id: uuid(200),
        slug: 'gl-08-linkedsignal',
        title: 'linkedSignal',
    },
    {
        code: 'Зд-20',
        kind: 'INTERVIEW_TASK',
        kindNumber: 20,
        published: false,
        id: null,
        slug: null,
        title: null,
    },
];

/** GET /api/courses/:slug — курс с модулями: moduleNumber, диапазоны и статьи уроков */
export const moduleSkeletonResponse = {
    ...courseSkeletonResponse,
    slug: 'modern-angular',
    sections: [
        {
            ...courseSkeletonResponse.sections[0]!,
            title: 'Signals',
            slug: 'signals',
            orderIndex: 2,
            moduleNumber: '02',
            lessonFrom: 23,
            lessonTo: 34,
            lessons: courseSkeletonResponse.sections[0]!.lessons.map((lesson, index) => ({
                ...lesson,
                sequenceOrder: 28 + index,
                articles: index === 0 ? lessonArticleCodes : [],
            })),
        },
    ],
    unsectionedLessons: [],
};

/** GET /api/articles/:id — статья с кодом, её уроки и вычисленные модули */
export const articleDetailResponse = {
    ...articleResponse,
    kind: 'GLOSSARY',
    kindNumber: 8,
    priority: 'P1',
    code: 'Гл-08',
    lessons: [
        {
            id: uuid(100),
            number: 28,
            title: 'linkedSignal: состояние, зависящее от источника',
            courseId: uuid(1),
            courseSlug: 'modern-angular',
        },
    ],
    modules: [signalsModule],
};

/** GET /api/courses/:slug/lessons/:lessonId/articles */
export const lessonPanelResponse = {
    lessonId: uuid(100),
    lessonNumber: 28,
    module: signalsModule,
    scope: 'lesson',
    items: [
        {
            id: uuid(200),
            slug: 'gl-08-linkedsignal',
            title: 'linkedSignal',
            code: 'Гл-08',
            kind: 'GLOSSARY',
            kindNumber: 8,
            priority: 'P1',
            status: 'PUBLISHED',
            lessons: [28],
        },
    ],
};

/** GET /api/courses/:slug/article-coverage — строка модуля 02 и итог по курсу */
export const courseCoverageResponse = {
    courseId: uuid(1),
    courseSlug: 'modern-angular',
    modules: [
        {
            module: signalsModule,
            lessonsTotal: 12,
            lessonsCreated: 12,
            lessonsWithArticles: 9,
            articlesCount: 14,
            articles: lessonArticleCodes,
        },
    ],
    totals: { lessons: 172, lessonsWithArticles: 66, articles: 74, articlesAcrossModules: 84 },
    articlesWithoutLessons: [],
    lessonsOutsideModules: [],
};

/** PUT /api/courses/:courseId/module-ranges */
export const replaceModuleRangesResponse = {
    modules: [
        { sectionId: uuid(10), title: 'Signals', orderIndex: 2, lessonFrom: 23, lessonTo: 34 },
    ],
    lessonsReassigned: 12,
};

// ─── Профиль ────────────────────────────────────────────────────────────

/** GET /api/profile/me */
export const profileResponse = {
    id: uuid(500),
    userId: uuid(900),
    username: 'evgeny_dev',
    firstName: null,
    lastName: null,
    avatarUrl: 'https://avatars.githubusercontent.com/u/1',
    bio: null,
    role: 'ADMIN',
    accounts: [{ provider: 'GITHUB', providerId: '12345' }],
    createdAt: CREATED,
    updatedAt: UPDATED,
};

// ─── Ошибки (DomainExceptionFilter) ─────────────────────────────────────

export const nestErrorBody = (
    statusCode: number,
    message: string | string[],
    error = 'BadRequestException',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any => ({
    statusCode,
    error,
    message,
    path: '/api/test',
    requestId: 'req-1',
    timestamp: UPDATED,
});
