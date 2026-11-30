import { TestBed } from '@angular/core/testing';

import { afterEach, describe, expect, it } from 'vitest';

import {
    DEMO_SITE_CONTENT_KEY,
    DemoSiteContentStore,
    EMPTY_DEMO_SITE_COPY,
    readDemoSiteContent,
} from './demo-site-content.store';
import { ENVIRONMENT } from './environment.config';

describe('demo site content', () => {
    afterEach(() => localStorage.removeItem(DEMO_SITE_CONTENT_KEY));

    it('saves validated copy per language and restores it from local storage', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: ENVIRONMENT, useValue: { demoMode: true } }],
        });
        const store = TestBed.inject(DemoSiteContentStore);
        expect(store.save('ru', { ...EMPTY_DEMO_SITE_COPY, title: '  Мой курс  ' })).toBe(true);
        expect(store.copy('ru').title).toBe('Мой курс');
        expect(store.copy('en')).toEqual(EMPTY_DEMO_SITE_COPY);
        expect(readDemoSiteContent(localStorage).ru?.title).toBe('Мой курс');
        expect(store.save('ru', { ...EMPTY_DEMO_SITE_COPY, title: 'x'.repeat(121) })).toBe(false);
        expect(store.copy('ru').title).toBe('Мой курс');
        expect(store.save('ru', EMPTY_DEMO_SITE_COPY)).toBe(true);
        expect(store.copy('ru')).toEqual(EMPTY_DEMO_SITE_COPY);
    });

    it('ignores malformed storage', () => {
        localStorage.setItem(DEMO_SITE_CONTENT_KEY, '{broken');
        expect(readDemoSiteContent(localStorage)).toEqual({});
        localStorage.setItem(DEMO_SITE_CONTENT_KEY, JSON.stringify({ ru: { title: 42 } }));
        expect(readDemoSiteContent(localStorage)).toEqual({});
    });

    it('does not read or modify demo content in production mode', () => {
        const data = JSON.stringify({ ru: { ...EMPTY_DEMO_SITE_COPY, title: 'Demo' } });
        localStorage.setItem(DEMO_SITE_CONTENT_KEY, data);
        TestBed.configureTestingModule({
            providers: [{ provide: ENVIRONMENT, useValue: { demoMode: false } }],
        });
        const store = TestBed.inject(DemoSiteContentStore);
        expect(store.copy('ru')).toEqual(EMPTY_DEMO_SITE_COPY);
        expect(store.save('ru', EMPTY_DEMO_SITE_COPY)).toBe(false);
        expect(localStorage.getItem(DEMO_SITE_CONTENT_KEY)).toBe(data);
    });
});
