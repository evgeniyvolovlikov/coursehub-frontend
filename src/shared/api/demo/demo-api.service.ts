import { HttpErrorResponse, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { DOCUMENT, Injectable, inject } from '@angular/core';

import { Observable, defer, of, throwError } from 'rxjs';
import * as z from 'zod';

import { ApiPaths } from '../api.paths';
import { DemoAccountSchema } from '../contracts/profile.contract';
import { DemoCourses } from './demo-courses';
import { DemoSession } from './demo-session';

const LoginSchema = z.strictObject({ account: DemoAccountSchema });

/** Локальный HTTP-транспорт. Неизвестные маршруты никогда не уходят в сеть. */
@Injectable({ providedIn: 'root' })
export class DemoApiService {
    private readonly document = inject(DOCUMENT);
    private readonly session = new DemoSession(this.storage());
    private readonly courses = new DemoCourses(this.storage(), true);

    handle(req: HttpRequest<unknown>, apiUrl: string): Observable<HttpEvent<unknown>> {
        return defer(() => {
            const path = req.url.slice(apiUrl.length);
            const respond = (body: unknown, status = 200): Observable<HttpEvent<unknown>> =>
                of(new HttpResponse({ body, status, url: req.url }));
            const fail = (status: number, message: string): Observable<never> =>
                throwError(
                    () =>
                        new HttpErrorResponse({
                            status,
                            url: req.url,
                            error: {
                                statusCode: status,
                                message,
                                error: message,
                                timestamp: new Date().toISOString(),
                            },
                        }),
                );

            if (req.method === 'POST' && path === ApiPaths.DEMO.LOGIN) {
                const parsed = LoginSchema.safeParse(req.body);
                if (!parsed.success) return fail(400, 'Invalid demo account');
                this.session.login(parsed.data.account);
                return respond(null, 204);
            }
            if (req.method === 'POST' && path === ApiPaths.AUTH.REFRESH) {
                return this.session.refresh()
                    ? respond({ success: true })
                    : fail(401, 'Unauthorized');
            }
            if (req.method === 'POST' && path === ApiPaths.AUTH.LOGOUT) {
                this.session.logout();
                return respond(null, 204);
            }
            if (req.method === 'GET' && path === ApiPaths.PROFILE.ME) {
                const profile = this.session.profile();
                return profile ? respond(profile) : fail(401, 'Unauthorized');
            }
            if (req.method === 'GET' && path === ApiPaths.AUTH.PROVIDERS) {
                return respond({ providers: [] });
            }
            const result = this.courses.handle(
                req.method,
                path,
                req.body,
                this.session.profile(),
                new URLSearchParams(req.params.toString()),
            );
            if (result) {
                if (result.status < 400) return respond(result.body, result.status);
                return throwError(
                    () =>
                        new HttpErrorResponse({
                            status: result.status,
                            url: req.url,
                            error: result.body,
                        }),
                );
            }
            return fail(404, 'Demo endpoint not implemented');
        });
    }

    private storage(): Storage | null {
        try {
            return this.document.defaultView?.localStorage ?? null;
        } catch {
            return null;
        }
    }
}
