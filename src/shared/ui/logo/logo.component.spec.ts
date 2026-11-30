import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { describe, expect, it } from 'vitest';

import { host, query, settle } from '../../../testing/ui';
import { LogoComponent } from './logo.component';

describe('LogoComponent', () => {
    it('ссылка на главную с переведённой подписью и названием CourseHub', async () => {
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
        const fixture = TestBed.createComponent(LogoComponent);
        await settle(fixture);

        const link = query<HTMLAnchorElement>(host(fixture), 'a');
        // Без <base href> Angular строит href от origin (http://localhost/) — сравниваем путь
        expect(new URL(link.getAttribute('href') ?? '', window.location.origin).pathname).toBe('/');
        expect(link.getAttribute('aria-label')).toBe('На главную CourseHub');
        expect(link.querySelector('.app-logo__accent')?.textContent?.trim()).toBe('CourseHub');
    });
});
