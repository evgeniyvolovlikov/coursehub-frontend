/**
 * Мок-API для E2E: отвечает за бэкенд и SSR-серверу (API_INTERNAL_URL), и браузеру
 * (через прокси /api в server.ts). Данные — те же фикстуры, что в unit-тестах.
 * Запускает Playwright (webServer в playwright.config.ts); Node 24 сам убирает типы из .ts.
 */
import { type IncomingMessage, type ServerResponse, createServer } from 'node:http';

import {
    courseSkeletonResponse,
    lessonDetailResponse,
    uuid,
} from '../src/testing/fixtures/api-responses.ts';

const PORT = Number(process.env['MOCK_API_PORT'] ?? 3999);

const demoCatalog = [
    {
        id: courseSkeletonResponse.id,
        slug: 'demo-project-management',
        title: 'Основы управления проектами',
        description: 'Демонстрационный курс',
        isPublished: true,
    },
    {
        id: uuid(2),
        slug: 'demo-interface-design',
        title: 'Основы дизайна интерфейсов',
        description: 'Демонстрационный курс',
        isPublished: true,
    },
];

/** Отдельная синтетическая фикстура E2E: в том числе текстовый и неготовый урок. */
function skeleton(slug: string) {
    const course = demoCatalog.find((item) => item.slug === slug);
    if (!course) return null;
    const offset = course.slug === 'demo-interface-design' ? 1000 : 0;
    return {
        ...courseSkeletonResponse,
        ...course,
        sections: courseSkeletonResponse.sections.map((section) => ({
            ...section,
            id: uuid(10 + offset),
            lessons: section.lessons.map((lesson) => ({
                ...lesson,
                id: uuid(99 + lesson.sequenceOrder + offset),
                sectionId: uuid(10 + offset),
                title: lesson.sequenceOrder === 1 ? 'Введение' : 'Практика',
                isReady: true,
            })),
        })),
        unsectionedLessons: courseSkeletonResponse.unsectionedLessons.map((lesson) => ({
            ...lesson,
            id: uuid(99 + lesson.sequenceOrder + offset),
            isReady: false,
        })),
    };
}

/** Деталь урока только своего курса; без видео — плеер не ходит на внешний CDN. */
function lessonDetail(slug: string, id: string): object | null {
    const course = skeleton(slug);
    if (!course) return null;
    const lessons = [
        ...course.sections.flatMap((section) => section.lessons),
        ...course.unsectionedLessons,
    ];
    const lesson = lessons.find((item) => item.id === id);
    return lesson
        ? { ...lessonDetailResponse, ...lesson, courseId: course.id, videoUrl: null }
        : null;
}

function send(res: ServerResponse, status: number, body?: unknown): void {
    if (body === undefined) {
        res.writeHead(status).end();
        return;
    }
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
}

const error = (statusCode: number, message: string): object => ({
    statusCode,
    message,
    error: message,
});

function route(req: IncomingMessage, res: ServerResponse): void {
    const path = new URL(req.url ?? '/', 'http://mock').pathname.replace(/^\/api/, '');
    const method = req.method ?? 'GET';

    if (method === 'GET' && path === '/health') return send(res, 200, { status: 'ok' });
    if (method === 'GET' && path === '/auth/providers') {
        return send(res, 200, { providers: ['yandex'] });
    }
    // Гость: профиля нет, refresh тоже не удаётся
    if (path === '/profile/me' || path === '/auth/refresh') {
        return send(res, 401, error(401, 'Unauthorized'));
    }
    if (method === 'POST' && path === '/analytics/events') return send(res, 204);

    if (method === 'GET' && path === '/courses') {
        return send(res, 200, demoCatalog);
    }
    if (method === 'GET' && path === '/courses/me/owned') {
        return send(res, 401, error(401, 'Unauthorized'));
    }

    const lesson = /^\/courses\/([^/]+)\/lessons\/([^/]+)$/.exec(path);
    if (method === 'GET' && lesson?.[1] && lesson[2]) {
        const detail = lessonDetail(decodeURIComponent(lesson[1]), decodeURIComponent(lesson[2]));
        return detail ? send(res, 200, detail) : send(res, 404, error(404, 'Not Found'));
    }

    const course = /^\/courses\/([^/]+)$/.exec(path);
    if (method === 'GET' && course?.[1]) {
        const data = skeleton(decodeURIComponent(course[1]));
        return data ? send(res, 200, data) : send(res, 404, error(404, 'Not Found'));
    }

    // Остальное (статьи урока, лайки, позиция видео) в сценариях не проверяется
    return send(res, 404, error(404, 'Not Found'));
}

createServer(route).listen(PORT, () => {
    console.log(`Мок-API: http://localhost:${PORT}/api`);
});
