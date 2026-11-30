import * as z from 'zod';

import { SLUG_PATTERN } from '../contracts/common.contract';
import { CourseSectionEntity, canAuthorEdit } from '../contracts/course.contract';
import { CourseModuleRange } from '../contracts/curriculum.contract';
import { LessonContentBlockSchema, LessonEntity } from '../contracts/lesson.contract';
import { UserProfile } from '../contracts/profile.contract';
import { DemoCourseData } from './demo-course-data';
import { DemoResult, conflict, denied, invalid, missing, ok, unauthorized } from './demo-result';

const SectionSchema = z.strictObject({
    title: z.string().min(1).max(255),
    slug: z.string().max(255).regex(SLUG_PATTERN),
    orderIndex: z.number().int().optional(),
});
const LessonSchema = z.strictObject({
    title: z.string().min(1).max(255),
    sequenceOrder: z.number().int().min(0),
    description: z.string().max(5000).nullish(),
    // Demo is text-only: no requests to external video providers.
    videoUrl: z.null().optional(),
    durationSeconds: z.number().int().nonnegative().optional(),
    isFree: z.boolean().optional(),
    hasCodeEditor: z.boolean().optional(),
    sectionId: z.uuid().nullish(),
    block: LessonContentBlockSchema.refine(
        (block) => block.data.content.length > 0 && block.data.content.length <= 50_000,
    ).nullish(),
});
const RangesSchema = z.strictObject({
    modules: z
        .array(
            z.strictObject({
                sectionId: z.uuid(),
                lessonFrom: z.number().int().min(1),
                lessonTo: z.number().int().min(1),
            }),
        )
        .min(1)
        .max(100),
});

function validRanges(modules: readonly CourseModuleRange[]): boolean {
    let expected = 1;
    let previousOrder = -Infinity;
    for (const module of [...modules].sort((a, b) => a.lessonFrom - b.lessonFrom)) {
        if (
            module.lessonFrom !== expected ||
            module.lessonTo < module.lessonFrom ||
            module.orderIndex <= previousOrder
        ) {
            return false;
        }
        expected = module.lessonTo + 1;
        previousOrder = module.orderIndex;
    }
    return true;
}

function moduleFor(number: number, modules: readonly CourseModuleRange[]): string | null {
    return (
        modules.find((module) => number >= module.lessonFrom && number <= module.lessonTo)
            ?.sectionId ?? null
    );
}

/** Аналог серверных правил конструктора для синтетического локального состояния. */
export class DemoCourseEditor {
    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
    ) {}

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
    ): DemoResult | null {
        const create = /^\/courses\/([^/]+)\/(sections|lessons|module-ranges)$/.exec(path);
        const item = /^\/courses\/(sections|lessons)\/([^/]+)$/.exec(path);
        if (create?.[1] && create[2]) {
            const kind = create[2];
            if (kind === 'module-ranges' ? method !== 'PUT' : method !== 'POST') {
                return null;
            }
            const courseId = create[1];
            const failure = this.check(courseId, user);
            if (failure) return failure;
            if (kind === 'sections') return this.createSection(courseId, body);
            if (kind === 'lessons') return this.createLesson(courseId, body);
            return this.replaceRanges(courseId, body);
        }
        if (!item?.[1] || !item[2] || (method !== 'PATCH' && method !== 'DELETE')) {
            return null;
        }
        const id = item[2];
        if (item[1] === 'sections') {
            const section = this.data.sections.find((entry) => entry.id === id);
            if (!section) return user ? missing() : unauthorized();
            const failure = this.check(section.courseId, user);
            if (failure) return failure;
            return method === 'PATCH'
                ? this.updateSection(section, body)
                : this.deleteSection(section);
        }
        const lesson = this.data.lessons.find((entry) => entry.id === id);
        if (!lesson) return user ? missing() : unauthorized();
        const failure = this.check(lesson.courseId, user);
        if (failure) return failure;
        if (method === 'PATCH') return this.updateLesson(lesson, body);
        this.data.lessons = this.data.lessons.filter((entry) => entry.id !== id);
        this.save();
        return ok(null, 204);
    }

    private check(courseId: string, user: UserProfile | null): DemoResult | null {
        if (!user) return unauthorized();
        const course = this.data.courses.find((entry) => entry.id === courseId);
        if (!course || (user.role !== 'ADMIN' && course.ownerId !== user.userId)) {
            return missing();
        }
        return user.role !== 'ADMIN' && !canAuthorEdit(course) ? denied() : null;
    }

    private modules(courseId: string): CourseModuleRange[] {
        return this.data.sections
            .filter((section) => section.courseId === courseId)
            .flatMap((section) =>
                section.lessonFrom === null || section.lessonTo === null
                    ? []
                    : [
                          {
                              sectionId: section.id,
                              title: section.title,
                              orderIndex: section.orderIndex,
                              lessonFrom: section.lessonFrom,
                              lessonTo: section.lessonTo,
                          },
                      ],
            );
    }

    private createSection(courseId: string, body: unknown): DemoResult {
        const parsed = SectionSchema.safeParse(body);
        if (!parsed.success) return invalid();
        const dto = parsed.data;
        if (this.sectionSlugTaken(courseId, dto.slug)) return conflict();
        const date = new Date().toISOString();
        const section: CourseSectionEntity = {
            ...dto,
            id: crypto.randomUUID(),
            courseId,
            orderIndex: dto.orderIndex ?? 0,
            lessonFrom: null,
            lessonTo: null,
            createdAt: date,
            updatedAt: date,
        };
        this.data.sections.push(section);
        return this.changed(section, 201);
    }

    private updateSection(section: CourseSectionEntity, body: unknown): DemoResult {
        const parsed = SectionSchema.partial().safeParse(body);
        if (!parsed.success) return invalid();
        const dto = parsed.data;
        if (dto.slug && this.sectionSlugTaken(section.courseId, dto.slug, section.id)) {
            return conflict();
        }
        if (dto.orderIndex !== undefined && section.lessonFrom !== null) {
            const orderIndex = dto.orderIndex;
            const modules = this.modules(section.courseId).map((module) =>
                module.sectionId === section.id ? { ...module, orderIndex } : module,
            );
            if (!validRanges(modules)) return invalid();
        }
        Object.assign(section, dto);
        return this.changed(section);
    }

    private deleteSection(section: CourseSectionEntity): DemoResult {
        if (section.lessonFrom !== null) return conflict();
        this.data.sections = this.data.sections.filter((entry) => entry.id !== section.id);
        for (const lesson of this.data.lessons) {
            if (lesson.sectionId === section.id) lesson.sectionId = null;
        }
        this.save();
        return ok(null, 204);
    }

    private sectionSlugTaken(courseId: string, slug: string, exclude?: string): boolean {
        return this.data.sections.some(
            (section) =>
                section.courseId === courseId && section.slug === slug && section.id !== exclude,
        );
    }

    private createLesson(courseId: string, body: unknown): DemoResult {
        const parsed = LessonSchema.safeParse(body);
        if (!parsed.success) return invalid();
        const dto = parsed.data;
        if (this.numberTaken(courseId, dto.sequenceOrder)) return conflict();
        const sectionId = this.assignment(courseId, dto.sequenceOrder, dto.sectionId);
        if (sectionId === undefined) return invalid();
        const date = new Date().toISOString();
        const lesson: LessonEntity = {
            id: crypto.randomUUID(),
            courseId,
            sectionId,
            title: dto.title,
            sequenceOrder: dto.sequenceOrder,
            description: dto.description ?? null,
            videoUrl: null,
            durationSeconds: dto.durationSeconds ?? 0,
            isFree: dto.isFree ?? false,
            hasCodeEditor: dto.hasCodeEditor ?? false,
            block: dto.block ?? null,
            createdAt: date,
            updatedAt: date,
        };
        this.data.lessons.push(lesson);
        return this.changed(lesson, 201);
    }

    private updateLesson(lesson: LessonEntity, body: unknown): DemoResult {
        const parsed = LessonSchema.partial().safeParse(body);
        if (!parsed.success) return invalid();
        const dto = parsed.data;
        const number = dto.sequenceOrder ?? lesson.sequenceOrder;
        if (this.numberTaken(lesson.courseId, number, lesson.id)) return conflict();
        const sectionId = this.assignment(lesson.courseId, number, dto.sectionId);
        if (sectionId === undefined) return invalid();
        Object.assign(lesson, dto, { sectionId });
        return this.changed(lesson);
    }

    private numberTaken(courseId: string, number: number, exclude?: string): boolean {
        return this.data.lessons.some(
            (lesson) =>
                lesson.courseId === courseId &&
                lesson.sequenceOrder === number &&
                lesson.id !== exclude,
        );
    }

    private assignment(
        courseId: string,
        number: number,
        requested?: string | null,
    ): string | null | undefined {
        const modules = this.modules(courseId);
        if (!modules.length) return null;
        const sectionId = moduleFor(number, modules);
        if (!sectionId || (requested && requested !== sectionId)) return undefined;
        return sectionId;
    }

    private replaceRanges(courseId: string, body: unknown): DemoResult {
        const parsed = RangesSchema.safeParse(body);
        if (!parsed.success) return invalid();
        const sections = this.data.sections.filter((section) => section.courseId === courseId);
        const modules: CourseModuleRange[] = [];
        const seen = new Set<string>();
        for (const range of parsed.data.modules) {
            const section = sections.find((entry) => entry.id === range.sectionId);
            if (!section) return missing();
            if (seen.has(section.id)) return invalid();
            seen.add(section.id);
            modules.push({ ...range, title: section.title, orderIndex: section.orderIndex });
        }
        if (!validRanges(modules)) return invalid();
        const lessons = this.data.lessons.filter((lesson) => lesson.courseId === courseId);
        if (lessons.some((lesson) => !moduleFor(lesson.sequenceOrder, modules))) {
            return invalid();
        }

        // Validate the whole set before writing any changes.
        for (const section of sections) {
            const module = modules.find((entry) => entry.sectionId === section.id);
            section.lessonFrom = module?.lessonFrom ?? null;
            section.lessonTo = module?.lessonTo ?? null;
        }
        let lessonsReassigned = 0;
        for (const lesson of lessons) {
            const sectionId = moduleFor(lesson.sequenceOrder, modules);
            if (sectionId !== lesson.sectionId) lessonsReassigned++;
            lesson.sectionId = sectionId;
        }
        this.save();
        return ok({
            modules: modules.sort((a, b) => a.lessonFrom - b.lessonFrom),
            lessonsReassigned,
        });
    }

    private changed(entity: CourseSectionEntity | LessonEntity, status = 200): DemoResult {
        entity.updatedAt = new Date().toISOString();
        this.save();
        return ok({ ...entity }, status);
    }
}
