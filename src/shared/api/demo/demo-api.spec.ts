import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ENVIRONMENT } from '../../config/environment.config';
import { apiInterceptor } from '../api.interceptor';
import { CourseListSchema, CourseSkeletonSchema } from '../contracts/course.contract';
import { LessonDetailSchema } from '../contracts/lesson.contract';
import { UserProfileSchema } from '../contracts/profile.contract';
import { DEMO_ACCESS_TTL_MS, DEMO_SESSION_KEY } from './demo-session';

describe('demo HTTP transport', () => {
    let http: HttpClient;

    beforeEach(() => {
        localStorage.removeItem(DEMO_SESSION_KEY);
        TestBed.configureTestingModule({
            providers: [
                { provide: ENVIRONMENT, useValue: { apiUrl: '/api', demoMode: true } },
                provideHttpClient(withInterceptors([apiInterceptor])),
                provideHttpClientTesting(),
            ],
        });
        http = TestBed.inject(HttpClient);
    });

    afterEach(() => {
        TestBed.inject(HttpTestingController).verify();
        localStorage.removeItem(DEMO_SESSION_KEY);
        vi.restoreAllMocks();
    });

    it('returns guest, signs in through HTTP and logs out without network', async () => {
        await expect(firstValueFrom(http.get('/api/profile/me'))).rejects.toMatchObject({
            statusCode: 401,
        });
        await firstValueFrom(http.post('/api/demo/session', { account: 'admin' }));
        const profile = UserProfileSchema.parse(await firstValueFrom(http.get('/api/profile/me')));
        expect(profile.role).toBe('ADMIN');
        await firstValueFrom(http.post('/api/auth/logout', {}));
        await expect(firstValueFrom(http.get('/api/profile/me'))).rejects.toMatchObject({
            statusCode: 401,
        });
    });

    it('runs the existing refresh interceptor for an expired demo access session', async () => {
        const clock = vi.spyOn(Date, 'now');
        clock.mockReturnValue(1000);
        await firstValueFrom(http.post('/api/demo/session', { account: 'student' }));
        clock.mockReturnValue(1000 + DEMO_ACCESS_TTL_MS);
        const profile = UserProfileSchema.parse(await firstValueFrom(http.get('/api/profile/me')));
        expect(profile.username).toBe('demo_student');
    });

    it('exposes lesson previews without purchase or authentication', async () => {
        const path = '/api/courses/demo-project-management';
        const skeleton = CourseSkeletonSchema.parse(await firstValueFrom(http.get(path)));
        const paid = skeleton.sections
            .flatMap((section) => section.lessons)
            .find((lesson) => !lesson.isFree)!;
        const detail = LessonDetailSchema.parse(
            await firstValueFrom(http.get(`${path}/lessons/${paid.id}`)),
        );
        expect(detail.block).not.toBeNull();
    });

    it('lists all demo courses only for an administrator through the local transport', async () => {
        await firstValueFrom(http.post('/api/demo/session', { account: 'student' }));
        await expect(firstValueFrom(http.get('/api/demo/courses'))).rejects.toMatchObject({
            statusCode: 403,
        });
        await firstValueFrom(http.post('/api/demo/session', { account: 'admin' }));
        const courses = CourseListSchema.parse(await firstValueFrom(http.get('/api/demo/courses')));
        expect(courses.map((course) => course.status)).toEqual(
            expect.arrayContaining(['PUBLISHED', 'DRAFT']),
        );
    });

    it('blocks external and non-API HTTP calls in demo without reaching the backend', async () => {
        for (const url of ['https://example.invalid/collect', '/collect', '/api-other']) {
            await expect(firstValueFrom(http.post(url, { sample: 'DEMO' }))).rejects.toMatchObject({
                statusCode: 403,
            });
        }
    });

    it('rejects invalid accounts and never forwards unknown API routes', async () => {
        await expect(
            firstValueFrom(http.post('/api/demo/session', { account: 'invalid' })),
        ).rejects.toMatchObject({ statusCode: 400 });
        await expect(firstValueFrom(http.get('/api/unimplemented'))).rejects.toMatchObject({
            statusCode: 404,
        });
    });
});
