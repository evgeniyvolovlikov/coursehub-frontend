import { AnalyticsSummary } from '../contracts/analytics.contract';
import { UserProfile } from '../contracts/profile.contract';
import { DemoCourseData } from './demo-course-data';
import { DemoResult, denied, invalid, ok, unauthorized } from './demo-result';

/** Explicitly synthetic fixture. Does not read browser telemetry or collect visitor events. */
export function demoAnalytics(
    data: DemoCourseData,
    user: UserProfile | null,
    query: URLSearchParams,
): DemoResult {
    if (!user) return unauthorized();
    if (user.role !== 'ADMIN') return denied();
    const days = Number(query.get('days') ?? 30);
    if (![7, 30, 90].includes(days)) return invalid();
    const to = new Date();
    to.setUTCHours(0, 0, 0, 0);
    const daily = Array.from({ length: days }, (_, index) => {
        const date = new Date(to.getTime() - (days - 1 - index) * 86_400_000);
        const visitors = 18 + ((date.getUTCDate() * 7) % 29);
        return { date: date.toISOString().slice(0, 10), visitors, pageViews: visitors * 3 + 9 };
    });
    const visitors = daily.reduce((total, item) => total + item.visitors, 0);
    const pageViews = daily.reduce((total, item) => total + item.pageViews, 0);
    const course = data.courses.find((item) => item.isPublished);
    const summary: AnalyticsSummary = {
        range: {
            from: new Date(to.getTime() - (days - 1) * 86_400_000).toISOString(),
            to: to.toISOString(),
            days,
        },
        totals: { visitors, pageViews },
        daily,
        funnel: [
            { step: 'VISITORS', count: visitors },
            { step: 'LESSON_OPENERS', count: Math.floor(visitors * 0.6) },
            { step: 'VIDEO_STARTERS', count: Math.floor(visitors * 0.4) },
            { step: 'VIDEO_COMPLETERS', count: Math.floor(visitors * 0.25) },
            { step: 'SIGNUPS', count: Math.floor(visitors * 0.16) },
            { step: 'CERTIFICATES', count: Math.floor(visitors * 0.05) },
        ],
        topPages: [
            { path: '/', views: Math.floor(pageViews * 0.45) },
            ...(course
                ? [{ path: '/courses/' + course.slug, views: Math.floor(pageViews * 0.3) }]
                : []),
        ],
        topLessons: data.lessons
            .filter((item) => item.courseId === course?.id)
            .slice(0, 5)
            .map((lesson, index) => ({
                lessonId: lesson.id,
                title: lesson.title,
                sequenceOrder: lesson.sequenceOrder,
                opens: Math.floor((visitors * 0.3) / (index + 1)),
            })),
        referrers: [{ host: 'example.test', visitors: Math.floor(visitors * 0.25) }],
        signupsByProvider: [{ provider: 'YANDEX', count: Math.floor(visitors * 0.16) }],
    };
    return ok(summary);
}
