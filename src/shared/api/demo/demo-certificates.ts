import {
    CERTIFICATE_CODE_PATTERN,
    Certificate,
    MyCertificateState,
} from '../contracts/certificate.contract';
import { UserProfile } from '../contracts/profile.contract';
import { DemoCourseData, StoredCourse } from './demo-course-data';
import { DemoResult, denied, missing, ok, unauthorized } from './demo-result';

type StoredCertificate = DemoCourseData['certificates'][number];
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export class DemoCertificates {
    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
    ) {}

    handle(method: string, path: string, user: UserProfile | null): DemoResult | null {
        if (method === 'GET' && path === '/certificates/me') {
            if (!user) return unauthorized();
            return ok(
                this.data.certificates
                    .filter((item) => item.userId === user.userId)
                    .map((item) => this.view(item)),
            );
        }
        const code = /^\/certificates\/([^/]+)$/.exec(path)?.[1];
        if (method === 'GET' && code) {
            const item = this.data.certificates.find((entry) => entry.code === code);
            return item && CERTIFICATE_CODE_PATTERN.test(code) ? ok(this.view(item)) : missing();
        }
        const match = /^\/courses\/([^/]+)\/certificate(?:\/(me))?$/.exec(path);
        if (!match?.[1]) return null;
        if (!user) return unauthorized();
        const course = this.data.courses.find((item) => item.slug === match[1] && item.isPublished);
        if (!course) return missing();
        const state = this.state(course, user);
        if (method === 'GET' && match[2] === 'me') return ok(state);
        if (method !== 'POST' || match[2]) return null;
        if (state.certificate) return ok(state.certificate);
        if (!state.eligible) return denied();

        let codeValue: string;
        do {
            const bytes = crypto.getRandomValues(new Uint8Array(12));
            const raw = Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('');
            codeValue = [raw.slice(0, 4), raw.slice(4, 8), raw.slice(8)].join('-');
        } while (this.data.certificates.some((item) => item.code === codeValue));
        const item: StoredCertificate = {
            code: codeValue,
            userId: user.userId,
            courseId: course.id,
            recipientName: user.username + ' (DEMO)',
            courseTitle: course.title,
            courseSlug: course.slug,
            lessonsCount: state.totalLessons,
            issuedAt: new Date().toISOString(),
        };
        this.data.certificates.push(item);
        this.save();
        return ok(this.view(item), 201);
    }

    private view(item: StoredCertificate): Certificate {
        const { code, recipientName, courseTitle, lessonsCount, issuedAt } = item;
        return {
            code,
            recipientName,
            courseTitle,
            lessonsCount,
            issuedAt,
            courseSlug:
                this.data.courses.find((course) => course.id === item.courseId)?.slug ??
                item.courseSlug,
        };
    }

    private state(course: StoredCourse, user: UserProfile): MyCertificateState {
        const lessons = this.data.lessons.filter((lesson) => lesson.courseId === course.id);
        const completedLessons = lessons.filter((lesson) =>
            this.data.progress.some(
                (progress) => progress.lessonId === lesson.id && progress.userId === user.userId,
            ),
        ).length;
        const item = this.data.certificates.find(
            (entry) => entry.courseId === course.id && entry.userId === user.userId,
        );
        const eligible =
            user.role !== 'ADMIN' && lessons.length > 0 && completedLessons === lessons.length;
        return {
            eligible: !!item || eligible,
            reason: item || eligible ? null : user.role === 'ADMIN' ? 'ADMIN' : 'NOT_COMPLETED',
            completedLessons,
            totalLessons: lessons.length,
            certificate: item ? this.view(item) : null,
        };
    }
}
