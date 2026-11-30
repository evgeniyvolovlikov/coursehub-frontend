import * as z from 'zod';

import {
    type DemoScenario,
    readDemoScenario,
    scenarioStorageKey,
} from '../../config/demo-scenario.config';
import { DEMO_PRIMARY_COURSE_ID } from '../../config/demo-template.config';
import { CourseEntitySchema, CourseSectionEntitySchema } from '../contracts/course.contract';
import { LessonEntitySchema } from '../contracts/lesson.contract';
import { NavCategoryEntitySchema, NavSectionEntitySchema } from '../contracts/navigation.contract';
import { ReviewRatingSchema, ReviewStatusSchema } from '../contracts/review.contract';
import { LinkedArticleSchema, categoryId, sectionId, seedDemoArticles } from './demo-article-data';
import { StoredCommentSchema, seedDemoComments } from './demo-comment-data';
import {
    DemoNewsletterSchema,
    StoredCertificateSchema,
    StoredSupportSchema,
    seedDemoNewsletter,
    seedDemoSupport,
} from './demo-extra-data';
import { populateDemoSample } from './demo-sample-data';
import { demoProfile } from './demo-session';

export const DEMO_COURSES_KEY = 'coursehub.demo.courses.v1';

const StoredCourseSchema = CourseEntitySchema.extend({
    ownerId: z.uuid(),
});
export type StoredCourse = z.infer<typeof StoredCourseSchema>;

export const DemoCourseDataSchema = z.object({
    courses: z.array(StoredCourseSchema),
    sections: z.array(CourseSectionEntitySchema),
    lessons: z.array(LessonEntitySchema),
    access: z.array(z.object({ courseId: z.uuid(), userId: z.uuid() })),
    articles: z.array(LinkedArticleSchema).default(seedDemoArticles),
    navigationSections: z
        .array(NavSectionEntitySchema)
        .default(() => [{ id: sectionId, title: 'Учебный справочник', orderIndex: 0 }]),
    navigationCategories: z
        .array(NavCategoryEntitySchema)
        .default(() => [{ id: categoryId, sectionId, title: 'Основные понятия', orderIndex: 0 }]),
    comments: z.array(StoredCommentSchema).default([]),
    certificates: z.array(StoredCertificateSchema).default([]),
    supportTickets: z.array(StoredSupportSchema).default(seedDemoSupport),
    newsletter: DemoNewsletterSchema.default(seedDemoNewsletter),
    articleLikes: z
        .array(z.object({ articleId: z.uuid(), userId: z.uuid(), likedAt: z.iso.datetime() }))
        .default([]),
    progress: z.array(z.object({ lessonId: z.uuid(), userId: z.uuid() })).default([]),
    likes: z
        .array(z.object({ lessonId: z.uuid(), userId: z.uuid(), likedAt: z.iso.datetime() }))
        .default([]),
    reviews: z
        .array(
            z.object({
                id: z.uuid(),
                courseId: z.uuid(),
                userId: z.uuid(),
                rating: ReviewRatingSchema,
                body: z.string(),
                status: ReviewStatusSchema,
                createdAt: z.iso.datetime(),
                editedAt: z.iso.datetime().nullable(),
            }),
        )
        .default([]),
    positions: z
        .array(
            z.object({
                lessonId: z.uuid(),
                userId: z.uuid(),
                positionSeconds: z.number().int().nonnegative(),
                durationSeconds: z.number().int().positive().nullable(),
                updatedAt: z.iso.datetime(),
            }),
        )
        .default([]),
});

export type DemoCourseData = z.infer<typeof DemoCourseDataSchema>;
const date = '2026-01-01T00:00:00.000Z';
const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export function seedDemoCourses(): DemoCourseData {
    const ownerId = demoProfile('author').userId;
    const courses: StoredCourse[] = [
        {
            id: DEMO_PRIMARY_COURSE_ID,
            slug: 'demo-project-management',
            title: 'Название вашего курса',
            description: 'Здесь будет описание вашего курса и результатов обучения.',
            priceMinor: 199_000,
            status: 'PUBLISHED',
            isPublished: true,
            ownerId,
            createdAt: date,
            updatedAt: date,
        },
        {
            id: uuid(103),
            slug: 'demo-product-thinking',
            title: 'Черновик вашего курса',
            description: 'Заготовка для проверки редактора учебной программы.',
            priceMinor: 0,
            status: 'DRAFT',
            isPublished: false,
            ownerId,
            createdAt: date,
            updatedAt: date,
        },
    ];
    const sections = [
        {
            id: uuid(201),
            courseId: DEMO_PRIMARY_COURSE_ID,
            title: 'Название первого раздела',
            slug: 'first-section',
            orderIndex: 0,
            lessonFrom: 1,
            lessonTo: 2,
        },
        {
            id: uuid(204),
            courseId: DEMO_PRIMARY_COURSE_ID,
            title: 'Название второго раздела',
            slug: 'second-section',
            orderIndex: 1,
            lessonFrom: 3,
            lessonTo: 4,
        },
        {
            id: uuid(203),
            courseId: uuid(103),
            title: 'Название раздела',
            slug: 'basics',
            orderIndex: 0,
            lessonFrom: 1,
            lessonTo: 2,
        },
    ].map((section) => ({ ...section, createdAt: date, updatedAt: date }));
    const lessons = [
        { id: uuid(301), courseId: DEMO_PRIMARY_COURSE_ID, sequenceOrder: 1 },
        { id: uuid(302), courseId: DEMO_PRIMARY_COURSE_ID, sequenceOrder: 2 },
        { id: uuid(303), courseId: DEMO_PRIMARY_COURSE_ID, sequenceOrder: 3 },
        { id: uuid(304), courseId: DEMO_PRIMARY_COURSE_ID, sequenceOrder: 4 },
        { id: uuid(321), courseId: uuid(103), sequenceOrder: 1 },
        { id: uuid(322), courseId: uuid(103), sequenceOrder: 2 },
    ].map((lesson) => {
        const section = sections.find(
            (entry) =>
                entry.courseId === lesson.courseId &&
                lesson.sequenceOrder >= entry.lessonFrom &&
                lesson.sequenceOrder <= entry.lessonTo,
        );
        return {
            ...lesson,
            sectionId: section?.id ?? null,
            title: `Название урока ${lesson.sequenceOrder}`,
            description: 'Здесь будет краткое описание вашего урока.',
            videoUrl: null,
            durationSeconds: 300,
            isFree: lesson.sequenceOrder === 1,
            hasCodeEditor: false,
            block: {
                type: 'TEXT' as const,
                data: {
                    format: 'MARKDOWN' as const,
                    content: [
                        '## Конспект урока',
                        '',
                        'Здесь будет ваш учебный материал.',
                        '',
                        '## Практическое задание',
                        '',
                        'Здесь будет задание для самостоятельной работы.',
                    ].join('\n'),
                },
            },
            createdAt: date,
            updatedAt: date,
        };
    });
    return DemoCourseDataSchema.parse({
        courses,
        sections,
        lessons,
        access: [],
        comments: seedDemoComments(uuid(301)),
    });
}

export function readDemoCourses(
    storage: Storage | null,
    scenario = readDemoScenario(storage),
): DemoCourseData {
    try {
        const raw = storage?.getItem(scenarioStorageKey(DEMO_COURSES_KEY, scenario));
        if (raw) {
            const result = DemoCourseDataSchema.safeParse(JSON.parse(raw));
            if (result.success) return result.data;
        }
    } catch {
        // Невалидные или недоступные данные заменяем синтетической начальной выборкой.
    }
    const data = seedDemoCourses();
    return scenario === 'sample' ? DemoCourseDataSchema.parse(populateDemoSample(data)) : data;
}

export function saveDemoCourses(
    storage: Storage | null,
    data: DemoCourseData,
    scenario: DemoScenario = readDemoScenario(storage),
): void {
    try {
        storage?.setItem(scenarioStorageKey(DEMO_COURSES_KEY, scenario), JSON.stringify(data));
    } catch {
        // При недоступном хранилище изменения живут до перезагрузки.
    }
}
