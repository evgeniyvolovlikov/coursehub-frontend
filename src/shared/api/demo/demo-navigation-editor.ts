import * as z from 'zod';

import { UserProfile } from '../contracts/profile.contract';
import { DemoCourseData } from './demo-course-data';
import { DemoResult, conflict, denied, invalid, missing, ok, unauthorized } from './demo-result';

const SectionSchema = z.strictObject({
    title: z.string().trim().min(1).max(255),
    orderIndex: z.number().int().optional(),
});
const CategorySchema = SectionSchema.extend({ sectionId: z.uuid() });

export class DemoNavigationEditor {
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
        const route = /^\/navigation\/(sections|categories)(?:\/([^/]+))?$/.exec(path);
        if (!route?.[1]) return null;
        if (!user) return unauthorized();
        if (user.role !== 'ADMIN') return denied();
        const id = route[2];
        if (route[1] === 'sections') {
            if (!id && method === 'POST') {
                const parsed = SectionSchema.safeParse(body);
                if (!parsed.success) return invalid();
                const section = {
                    id: crypto.randomUUID(),
                    title: parsed.data.title,
                    orderIndex: parsed.data.orderIndex ?? 0,
                };
                this.data.navigationSections.push(section);
                this.save();
                return ok(section, 201);
            }
            const section = this.data.navigationSections.find((entry) => entry.id === id);
            if (!section) return missing();
            if (method === 'PATCH') {
                const parsed = SectionSchema.partial().safeParse(body);
                if (!parsed.success) return invalid();
                Object.assign(section, parsed.data);
                this.save();
                return ok(section);
            }
            if (method === 'DELETE') {
                const ids = new Set(
                    this.data.navigationCategories
                        .filter((entry) => entry.sectionId === id)
                        .map((entry) => entry.id),
                );
                if (this.data.articles.some((entry) => ids.has(entry.article.categoryId))) {
                    return conflict();
                }
                this.data.navigationCategories = this.data.navigationCategories.filter(
                    (entry) => !ids.has(entry.id),
                );
                this.data.navigationSections = this.data.navigationSections.filter(
                    (entry) => entry.id !== id,
                );
                this.save();
                return ok(null, 204);
            }
            return null;
        }
        if (!id && method === 'POST') {
            const parsed = CategorySchema.safeParse(body);
            if (!parsed.success) return invalid();
            if (!this.data.navigationSections.some((entry) => entry.id === parsed.data.sectionId)) {
                return missing();
            }
            const category = {
                ...parsed.data,
                id: crypto.randomUUID(),
                orderIndex: parsed.data.orderIndex ?? 0,
            };
            this.data.navigationCategories.push(category);
            this.save();
            return ok(category, 201);
        }
        const category = this.data.navigationCategories.find((entry) => entry.id === id);
        if (!category) return missing();
        if (method === 'PATCH') {
            const parsed = CategorySchema.partial().safeParse(body);
            if (!parsed.success) return invalid();
            const sectionId = parsed.data.sectionId;
            if (
                sectionId &&
                !this.data.navigationSections.some((entry) => entry.id === sectionId)
            ) {
                return missing();
            }
            Object.assign(category, parsed.data);
            this.save();
            return ok(category);
        }
        if (method === 'DELETE') {
            if (this.data.articles.some((entry) => entry.article.categoryId === id)) {
                return conflict();
            }
            this.data.navigationCategories = this.data.navigationCategories.filter(
                (entry) => entry.id !== id,
            );
            this.save();
            return ok(null, 204);
        }
        return null;
    }
}
