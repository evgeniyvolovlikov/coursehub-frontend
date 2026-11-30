import { DEMO_PRIMARY_COURSE_ID } from '../../config/demo-template.config';
import type { DemoCourseData } from './demo-course-data';
import { demoProfile } from './demo-session';

const LESSONS = [
    {
        title: 'Цель и границы проекта',
        description: 'Формулируем результат и определяем, что входит в проект.',
        content:
            'Цель проекта описывает проверяемый результат. Зафиксируйте критерии успеха и ограничения до начала работы.\n\n**Практика:** сформулируйте цель создания учебного сайта и три критерия её достижения.',
    },
    {
        title: 'Декомпозиция задач',
        description: 'Разбиваем крупную работу на небольшие проверяемые задачи.',
        content:
            'Декомпозиция помогает оценить объём работ. У каждой задачи должен быть понятный результат и критерий готовности.\n\n**Практика:** разбейте запуск учебного сайта на пять задач и укажите результат каждой.',
    },
    {
        title: 'Приоритеты и зависимости',
        description: 'Определяем порядок выполнения и минимальный объём релиза.',
        content:
            'Сначала выделите обязательные задачи, затем определите зависимости между ними. Не начинайте зависимую задачу, пока её предпосылки не готовы.\n\n**Практика:** составьте порядок выполнения задач из предыдущего урока.',
    },
    {
        title: 'Проверка результата',
        description: 'Проводим приёмку и подводим итоги проекта.',
        content:
            'Сравните полученный результат с критериями успеха. Зафиксируйте открытые дефекты и следующие шаги.\n\n**Практика:** составьте чек-лист приёмки учебного сайта.',
    },
] as const;

const ARTICLES: Readonly<Record<string, { title: string; text: string }>> = {
    'Гл-01': {
        title: 'Цель проекта',
        text: 'Проверяемый результат, ради которого выполняется проект. Цель должна быть понятна участникам и иметь критерии достижения.',
    },
    'Шп-01': {
        title: 'Чек-лист декомпозиции',
        text: '1. Определите результат.\n2. Разделите работу на части.\n3. Уточните критерий готовности каждой задачи.',
    },
    'Гл-02': {
        title: 'Зависимость задач',
        text: 'Связь, при которой начало или завершение одной задачи зависит от результата другой.',
    },
    'Ал-01': {
        title: 'Определение порядка задач',
        text: '1. Перечислите задачи.\n2. Найдите зависимости.\n3. Выберите готовые к выполнению задачи.\n4. Повторите до завершения плана.',
    },
    'Зд-01': {
        title: 'Приёмка учебного сайта',
        text: 'Условие: сайт готов к релизу, но не проверены вход и редактор уроков. Составьте критерии приёмки и определите блокирующие дефекты.',
    },
};

/** Enrich only the existing demo fixtures; IDs, lesson links and module ranges stay unchanged. */
export function populateDemoSample(data: DemoCourseData): DemoCourseData {
    const student = demoProfile('student').userId;
    const author = demoProfile('author').userId;
    const primary = data.courses.find((course) => course.id === DEMO_PRIMARY_COURSE_ID);
    if (!primary) return data;

    primary.title = 'Основы управления проектами';
    primary.description = 'Демонстрационный курс: от постановки цели до приёмки результата.';
    const sections = data.sections.filter((section) => section.courseId === primary.id);
    for (const section of sections) {
        section.title = section.orderIndex === 0 ? 'Планирование проекта' : 'Выполнение и приёмка';
    }
    const lessons = data.lessons.filter((lesson) => lesson.courseId === primary.id);
    for (const lesson of lessons) {
        const sample = LESSONS[lesson.sequenceOrder - 1];
        if (!sample) continue;
        lesson.title = sample.title;
        lesson.description = sample.description;
        lesson.block = {
            type: 'TEXT',
            data: { format: 'MARKDOWN', content: sample.content },
        };
    }

    for (const entry of data.articles) {
        const sample = ARTICLES[entry.article.code ?? ''];
        if (!sample) continue;
        Object.assign(entry.article, {
            title: sample.title,
            leadText: sample.text,
            description: sample.text,
            blocks: [{ type: 'TEXT', data: { format: 'MARKDOWN', content: sample.text } }],
        });
    }

    const date = '2026-01-02T10:00:00.000Z';
    data.progress = lessons.map((lesson) => ({ lessonId: lesson.id, userId: student }));
    data.likes = lessons.slice(0, 1).map((lesson) => ({
        lessonId: lesson.id,
        userId: student,
        likedAt: date,
    }));
    data.articleLikes = data.articles.slice(0, 1).map(({ article }) => ({
        articleId: article.id,
        userId: student,
        likedAt: date,
    }));
    data.reviews = [
        {
            id: '00000000-0000-4000-8000-000000000921',
            courseId: primary.id,
            userId: student,
            rating: 5,
            body: 'Демонстрационный отзыв: понятная структура курса и практические задания.',
            status: 'PUBLISHED',
            createdAt: date,
            editedAt: null,
        },
    ];
    for (const comment of data.comments) {
        if (comment.authorId === student) {
            comment.body = 'Демо: как проверить, что цель проекта сформулирована правильно?';
        } else if (comment.authorId === author) {
            comment.body = 'Демо: добавьте конкретный результат и проверяемые критерии успеха.';
        }
    }
    return data;
}
