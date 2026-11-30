/** Чистые функции SEO: адреса, обрезка описаний, JSON-LD. Без Angular — тестируются напрямую */

export const SITE_NAME = 'CourseHub';
/** Google обрезает описание примерно на 155–160 символах */
export const DESCRIPTION_MAX_LENGTH = 160;
/** og-картинки бэкенда — 1200×630 (og-card.template.ts) */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

const OG_LOCALES: Readonly<Record<string, string>> = { ru: 'ru_RU', en: 'en_US', zh: 'zh_CN' };

export function ogLocale(lang: string): string {
    return OG_LOCALES[lang] ?? 'ru_RU';
}

/** origin абсолютного адреса; для пустого или относительного — null (без исключения) */
function originOf(url: string): string | null {
    try {
        return new URL(url).origin;
    } catch {
        return null;
    }
}

/**
 * Канонический адрес: origin + путь без query, hash и хвостового «/».
 * ?lesson=…&comment=… — состояние страницы, а не отдельная страница для поиска.
 */
export function canonicalUrl(origin: string, path: string): string {
    const base = origin.replace(/\/+$/, '');
    const clean = (path.split(/[?#]/)[0] ?? '').replace(/\/+$/, '');
    if (!clean) return base;
    return `${base}${clean.startsWith('/') ? clean : `/${clean}`}`;
}

/** Абсолютный адрес API: apiUrl бывает относительным (/api) — тогда от origin сайта */
export function absoluteApiUrl(origin: string, apiUrl: string, path: string): string {
    const base = /^https?:\/\//i.test(apiUrl) ? apiUrl : `${origin.replace(/\/+$/, '')}${apiUrl}`;
    return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Описание для сниппета: одна строка, по границе слова, с многоточием */
export function clampDescription(text: string, max = DESCRIPTION_MAX_LENGTH): string {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max - 1);
    const space = cut.lastIndexOf(' ');
    return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:—-]+$/, '')}…`;
}

/**
 * JSON-LD в <script type="application/ld+json">. «<» экранируем: строка «</script>»
 * в названии курса иначе закрыла бы тег — классическая XSS-дыра JSON-LD.
 */
export function serializeJsonLd(data: unknown): string {
    return JSON.stringify(data)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

export interface CourseJsonLdInput {
    name: string;
    description: string;
    url: string;
    lessonsCount: number;
    inLanguage: string;
    image: string | null;
}

/** schema.org/Course: карточка курса в поиске Google */
export function courseJsonLd(course: CourseJsonLdInput): Record<string, unknown> {
    const origin = originOf(course.url);
    return {
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: course.name,
        description: course.description,
        url: course.url,
        inLanguage: course.inLanguage,
        ...(course.image ? { image: course.image } : {}),
        // Адрес сайта неизвестен — разметка без url провайдера, а не упавшая страница
        provider: { '@type': 'Organization', name: SITE_NAME, ...(origin ? { url: origin } : {}) },
        hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: 'online',
            courseWorkload: `${course.lessonsCount} lessons`,
        },
        isAccessibleForFree: true,
    };
}
