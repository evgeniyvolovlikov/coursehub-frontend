import * as z from 'zod';

import { DEMO_IMAGE_URL } from '../../config/demo-feature.config';
import { Article, ArticleSchema } from '../contracts/article.contract';
import { SLUG_PATTERN } from '../contracts/common.contract';
import { ArticleCurriculum, formatArticleCode } from '../contracts/curriculum.contract';
import { UserProfile } from '../contracts/profile.contract';
import { LinkedArticle } from './demo-article-data';
import { DemoCourseData } from './demo-course-data';
import { DemoNavigationEditor } from './demo-navigation-editor';
import { DemoResult, conflict, denied, invalid, missing, ok, unauthorized } from './demo-result';

const InputSchema = ArticleSchema.omit({
    id: true,
    authorId: true,
    code: true,
    createdAt: true,
    updatedAt: true,
})
    .extend({
        title: z.string().trim().min(1).max(255),
        slug: z.string().max(255).regex(SLUG_PATTERN),
        readingTimeMinutes: z.number().int().min(1),
    })
    .strict();
const PatchSchema = InputSchema.partial();
const LinksSchema = z.strictObject({ lessonIds: z.array(z.uuid()).max(50) });

export class DemoArticleEditor {
    private readonly navigation: DemoNavigationEditor;

    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
        private readonly curriculum: (entry: LinkedArticle) => ArticleCurriculum,
    ) {
        this.navigation = new DemoNavigationEditor(data, save);
    }

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
    ): DemoResult | null {
        const detail = /^\/articles\/([^/]+)$/.exec(path);
        const links = /^\/articles\/([^/]+)\/lessons$/.exec(path);
        if (path.startsWith('/navigation/')) {
            return this.navigation.handle(method, path, body, user);
        }
        if (!((method === 'POST' && path === '/articles') || detail || links)) return null;
        if (!user) return unauthorized();
        if (user.role !== 'ADMIN') return denied();
        if (method === 'POST' && path === '/articles') {
            const parsed = InputSchema.safeParse(body);
            if (!parsed.success) return invalid();
            const date = new Date().toISOString();
            const article: Article = {
                ...parsed.data,
                id: crypto.randomUUID(),
                authorId: user.userId,
                code: null,
                createdAt: date,
                updatedAt: date,
            };
            const failure = this.validate(article);
            if (failure) return failure;
            this.data.articles.push({ article, lessonIds: [] });
            this.save();
            return ok(article, 201);
        }
        const id = detail?.[1] ?? links?.[1];
        const entry = this.data.articles.find((item) => item.article.id === id);
        if (!entry) return missing();
        if (method === 'PUT' && links) {
            const parsed = LinksSchema.safeParse(body);
            if (!parsed.success) return invalid();
            const ids = [...new Set(parsed.data.lessonIds)];
            if (!ids.length && entry.article.code) return invalid();
            const lessons = this.data.lessons.filter((lesson) => ids.includes(lesson.id));
            if (lessons.length !== ids.length) return missing();
            if (new Set(lessons.map((lesson) => lesson.courseId)).size > 1) return invalid();
            entry.lessonIds = ids;
            this.save();
            return ok(this.curriculum(entry));
        }
        if (method === 'PATCH' && detail) {
            const parsed = PatchSchema.safeParse(body);
            if (!parsed.success) return invalid();
            const patch = Object.fromEntries(
                Object.entries(parsed.data).filter(([key]) => Object.hasOwn(body as object, key)),
            );
            const candidate = ArticleSchema.safeParse({
                ...entry.article,
                ...patch,
                updatedAt: new Date().toISOString(),
            });
            if (!candidate.success) return invalid();
            const failure = this.validate(candidate.data);
            if (failure) return failure;
            entry.article = candidate.data;
            this.save();
            return ok(entry.article);
        }
        if (method === 'DELETE' && detail) {
            this.data.articles = this.data.articles.filter((item) => item !== entry);
            this.save();
            return ok(null, 204);
        }
        return null;
    }

    private validate(article: Article): DemoResult | null {
        const category = this.data.navigationCategories.find(
            (entry) => entry.id === article.categoryId,
        );
        if (!category) {
            return missing();
        }
        if ((article.kind === null) !== (article.kindNumber === null)) return invalid();
        const number = article.kindNumber;
        if (number !== null && (number < 1 || number > 99)) return invalid();
        // Local demo does not load externally supplied images.
        if (
            article.coverImage ||
            article.blocks.some(
                (block) => block.type === 'IMAGE' && block.data.url !== DEMO_IMAGE_URL,
            )
        ) {
            return invalid();
        }
        article.code =
            article.kind && number !== null
                ? formatArticleCode({ kind: article.kind, kindNumber: number })
                : null;
        if (
            this.data.articles.some(
                (entry) =>
                    entry.article.id !== article.id &&
                    (entry.article.slug === article.slug ||
                        (article.code !== null && entry.article.code === article.code)),
            )
        ) {
            return conflict();
        }
        return null;
    }
}
