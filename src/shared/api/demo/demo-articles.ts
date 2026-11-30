import { ArticleListItemSchema } from '../contracts/article.contract';
import {
    ArticleCodeRef,
    ArticleCurriculum,
    ArticleLessonRef,
    CourseArticleCatalog,
    CourseArticleCoverage,
    ModuleRef,
    PanelArticle,
    compareArticleCodes,
    formatModuleNumber,
} from '../contracts/curriculum.contract';
import { LessonEntity } from '../contracts/lesson.contract';
import { UserProfile } from '../contracts/profile.contract';
import { LinkedArticle } from './demo-article-data';
import { DemoArticleEditor } from './demo-article-editor';
import { DemoCourseData, StoredCourse } from './demo-course-data';
import { DemoResult, missing, ok, unauthorized } from './demo-result';

/** Синтетический справочник; модуль вычисляется из номера урока и диапазона. */
export class DemoArticles {
    private readonly editor: DemoArticleEditor;

    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
    ) {
        this.editor = new DemoArticleEditor(data, save, (entry) => this.curriculum(entry));
    }

    codes(lessonId: string, user: UserProfile | null = null): ArticleCodeRef[] {
        return this.data.articles
            .filter((entry) => entry.lessonIds.includes(lessonId) && entry.article.code !== null)
            .map(({ article }) => ({
                code: article.code!,
                kind: article.kind!,
                kindNumber: article.kindNumber!,
                published: article.status === 'PUBLISHED',
                id: article.status === 'PUBLISHED' || user?.role === 'ADMIN' ? article.id : null,
                slug:
                    article.status === 'PUBLISHED' || user?.role === 'ADMIN' ? article.slug : null,
                title:
                    article.status === 'PUBLISHED' || user?.role === 'ADMIN' ? article.title : null,
            }))
            .sort(compareArticleCodes);
    }

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
        query: URLSearchParams,
    ): DemoResult | null {
        const visible = this.visibleArticles(user);
        const engagementRoute = /^\/articles\/([^/]+)\/(engagement|like|view)$/.exec(path);
        if (engagementRoute?.[1]) {
            const id = engagementRoute[1];
            const action = engagementRoute[2];
            if (!visible.some(({ article }) => article.id === id)) return missing();
            const isRead = action === 'engagement' && method === 'GET';
            const isLike = action === 'like' && (method === 'PUT' || method === 'DELETE');
            const isView = action === 'view' && method === 'PUT';
            if (!isRead && !isLike && !isView) return null;
            if (!isRead && !user) return unauthorized();
            if (user && user.role !== 'ADMIN' && isLike) {
                this.data.articleLikes = this.data.articleLikes.filter(
                    (item) => item.articleId !== id || item.userId !== user.userId,
                );
                if (method === 'PUT') {
                    this.data.articleLikes.push({
                        articleId: id,
                        userId: user.userId,
                        likedAt: new Date().toISOString(),
                    });
                }
                this.save();
            }
            const likes = this.data.articleLikes.filter((item) => item.articleId === id);
            return ok({
                viewsCount: 0,
                likesCount: likes.length,
                commentsCount: 0,
                likedByMe: likes.some((item) => item.userId === user?.userId),
                viewedByMe: false,
            });
        }
        if (method !== 'GET') return this.editor.handle(method, path, body, user);
        if (path === '/articles/navigation-tree') {
            const published = visible.filter(({ article }) => article.status === 'PUBLISHED');
            return ok(
                [...this.data.navigationSections]
                    .sort((a, b) => a.orderIndex - b.orderIndex)
                    .map((section) => ({
                        ...section,
                        items: this.data.navigationCategories
                            .filter((category) => category.sectionId === section.id)
                            .sort((a, b) => a.orderIndex - b.orderIndex)
                            .map((category) => ({
                                ...category,
                                children: published
                                    .filter(({ article }) => article.categoryId === category.id)
                                    .map(({ article }) => ({
                                        id: article.id,
                                        title: article.title,
                                        slug: article.slug,
                                        tag: article.tags[0] ?? null,
                                    })),
                            })),
                    })),
            );
        }
        if (path === '/articles') {
            const category = query.get('categoryId');
            const status = query.get('status');
            const filtered = visible.filter(
                ({ article }) =>
                    (!category || category === article.categoryId) &&
                    (user?.role !== 'ADMIN' || !status || status === article.status),
            );
            const offset = Math.max(0, Number(query.get('offset') ?? 0) || 0);
            const limit = Math.min(100, Math.max(1, Number(query.get('limit') ?? 10) || 10));
            return ok({
                items: filtered
                    .slice(offset, offset + limit)
                    .map(({ article }) => ArticleListItemSchema.parse(article)),
                total: filtered.length,
            });
        }
        const detail = /^\/articles\/([^/]+)$/.exec(path);
        if (detail?.[1]) {
            const entry = visible.find(({ article }) => article.id === detail[1]);
            if (!entry) return missing();
            return ok({ ...entry.article, ...this.curriculum(entry, user) });
        }
        const match = /^\/courses\/([^/]+)\/(articles|article-coverage)$/.exec(path);
        const panel = /^\/courses\/([^/]+)\/lessons\/([^/]+)\/articles$/.exec(path);
        const slug = match?.[1] ?? panel?.[1];
        if (!slug) return null;
        const course = this.data.courses.find((entry) => entry.slug === slug);
        if (!course || (!course.isPublished && user?.role !== 'ADMIN')) return missing();
        if (panel?.[2]) {
            const lesson = this.data.lessons.find(
                (entry) => entry.id === panel[2] && entry.courseId === course.id,
            );
            if (!lesson) return missing();
            const module = this.moduleFor(lesson, this.modules(course.id));
            const own = this.panelItems(course, [lesson], user);
            const related = module
                ? this.data.lessons.filter(
                      (item) =>
                          item.courseId === course.id &&
                          item.sequenceOrder >= module.lessonFrom &&
                          item.sequenceOrder <= module.lessonTo,
                  )
                : [];
            return ok({
                lessonId: lesson.id,
                lessonNumber: lesson.sequenceOrder,
                module,
                scope: own.length || !module ? 'lesson' : 'module',
                items: own.length ? own : this.panelItems(course, related, user),
            });
        }
        return match?.[2] === 'articles'
            ? ok(this.catalog(course, user))
            : ok(this.coverage(course, user));
    }

    private visibleArticles(user: UserProfile | null): LinkedArticle[] {
        return this.data.articles.filter((entry) => {
            if (user?.role === 'ADMIN') return true;
            if (entry.article.status !== 'PUBLISHED') return false;
            return (
                entry.lessonIds.length === 0 ||
                this.data.lessons.some(
                    (lesson) =>
                        entry.lessonIds.includes(lesson.id) &&
                        this.data.courses.some(
                            (course) => course.id === lesson.courseId && course.isPublished,
                        ),
                )
            );
        });
    }

    private curriculum(entry: LinkedArticle, user?: UserProfile | null): ArticleCurriculum {
        const lessons: ArticleLessonRef[] = [];
        const modules = new Map<string, ModuleRef>();
        for (const lesson of this.data.lessons) {
            if (!entry.lessonIds.includes(lesson.id)) continue;
            const course = this.data.courses.find((item) => item.id === lesson.courseId);
            if (!course || (user !== undefined && user?.role !== 'ADMIN' && !course.isPublished)) {
                continue;
            }
            lessons.push({
                id: lesson.id,
                number: lesson.sequenceOrder,
                title: lesson.title,
                courseId: course.id,
                courseSlug: course.slug,
            });
            const module = this.moduleFor(lesson, this.modules(course.id));
            if (module) modules.set(module.id, module);
        }
        return {
            lessons: lessons.sort((a, b) => a.number - b.number),
            modules: [...modules.values()].sort((a, b) => a.lessonFrom - b.lessonFrom),
        };
    }

    private modules(courseId: string): ModuleRef[] {
        return this.data.sections
            .filter((section) => section.courseId === courseId)
            .flatMap((section) =>
                section.lessonFrom === null || section.lessonTo === null
                    ? []
                    : [
                          {
                              id: section.id,
                              number: formatModuleNumber(section.orderIndex),
                              title: section.title,
                              lessonFrom: section.lessonFrom,
                              lessonTo: section.lessonTo,
                          },
                      ],
            )
            .sort((a, b) => a.lessonFrom - b.lessonFrom);
    }

    private moduleFor(lesson: LessonEntity, modules: readonly ModuleRef[]): ModuleRef | null {
        return (
            modules.find(
                (module) =>
                    lesson.sequenceOrder >= module.lessonFrom &&
                    lesson.sequenceOrder <= module.lessonTo,
            ) ?? null
        );
    }

    private panelItems(
        course: StoredCourse,
        lessons: readonly LessonEntity[],
        user: UserProfile | null,
    ): PanelArticle[] {
        return this.visibleArticles(user).flatMap(({ article, lessonIds }) => {
            if (!article.code) return [];
            const linked = this.data.lessons.filter(
                (entry) => lessonIds.includes(entry.id) && entry.courseId === course.id,
            );
            if (!linked.some((entry) => lessons.some((lesson) => lesson.id === entry.id))) {
                return [];
            }
            return [
                {
                    id: article.id,
                    slug: article.slug,
                    title: article.title,
                    code: article.code!,
                    kind: article.kind!,
                    kindNumber: article.kindNumber!,
                    priority: article.priority,
                    status: article.status,
                    lessons: linked.map((lesson) => lesson.sequenceOrder).sort((a, b) => a - b),
                },
            ];
        });
    }

    private catalog(course: StoredCourse, user: UserProfile | null): CourseArticleCatalog {
        const modules = this.modules(course.id);
        const lessons = this.data.lessons.filter((lesson) => lesson.courseId === course.id);
        return {
            courseId: course.id,
            courseSlug: course.slug,
            modules,
            items: this.panelItems(course, lessons, user).map((article) => ({
                ...article,
                moduleIds: modules
                    .filter((module) =>
                        article.lessons.some((n) => n >= module.lessonFrom && n <= module.lessonTo),
                    )
                    .map((module) => module.id),
            })),
        };
    }

    private uniqueCodes(
        lessons: readonly LessonEntity[],
        user: UserProfile | null,
    ): ArticleCodeRef[] {
        const codes = lessons.flatMap((lesson) => this.codes(lesson.id, user));
        const unique = [...new Map(codes.map((code) => [code.code, code])).values()];
        return unique.sort(compareArticleCodes);
    }

    private coverage(course: StoredCourse, user: UserProfile | null): CourseArticleCoverage {
        const lessons = this.data.lessons.filter((lesson) => lesson.courseId === course.id);
        const modules = this.modules(course.id);
        const lessonsWithArticles = lessons.filter((lesson) => this.codes(lesson.id).length);
        const rows = modules.map((module) => {
            const assigned = lessons.filter((lesson) => this.moduleFor(lesson, modules) === module);
            const codes = this.uniqueCodes(assigned, user);
            const withArticles = assigned.filter((lesson) => this.codes(lesson.id).length);
            return {
                module,
                lessonsTotal: module.lessonTo - module.lessonFrom + 1,
                lessonsCreated: assigned.length,
                lessonsWithArticles: withArticles.length,
                articlesCount: codes.length,
                articles: codes,
            };
        });
        return {
            courseId: course.id,
            courseSlug: course.slug,
            modules: rows,
            totals: {
                lessons: lessons.length,
                lessonsWithArticles: lessonsWithArticles.length,
                articles: this.uniqueCodes(lessons, user).length,
                articlesAcrossModules: rows.reduce((sum, row) => sum + row.articlesCount, 0),
            },
            articlesWithoutLessons: [],
            lessonsOutsideModules: lessons
                .filter((lesson) => !this.moduleFor(lesson, modules))
                .map((lesson) => lesson.sequenceOrder),
        };
    }
}
