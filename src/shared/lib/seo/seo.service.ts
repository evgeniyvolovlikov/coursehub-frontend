import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, Injectable, PLATFORM_ID, REQUEST, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { ENVIRONMENT } from '../../config/environment.config';
import { LanguageStore } from '../../i18n';
import {
    OG_IMAGE_SIZE,
    SITE_NAME,
    absoluteApiUrl,
    canonicalUrl,
    clampDescription,
    ogLocale,
    serializeJsonLd,
} from './seo-format';
import { SERVER_SITE_URL } from './server-site-url';

export interface SeoPage {
    /** Заголовок страницы целиком (то, что видно во вкладке и в выдаче) */
    title: string;
    description: string;
    /** Путь страницы для canonical и og:url: /courses/demo-project-management */
    path: string;
    /** Путь og-картинки в API (/og/courses/…) или абсолютный адрес; null — без картинки */
    image?: string | null;
    type?: 'website' | 'article' | 'profile';
    /** Не индексировать (личные страницы): ссылку можно расшарить, в поиск она не попадёт */
    noindex?: boolean;
    /** schema.org-разметка; null — убрать */
    jsonLd?: Record<string, unknown> | null;
}

const CANONICAL_SELECTOR = 'link[rel="canonical"]';
const JSON_LD_ID = 'ngalg-jsonld';

/**
 * Мета-теги страницы: title, description, canonical, Open Graph, Twitter и JSON-LD.
 * Работает одинаково в браузере и при SSR (DOCUMENT на сервере — документ ответа),
 * поэтому краулеры соцсетей, которые не выполняют JS, получают готовые теги.
 * Каждый вызов setPage заменяет ВСЕ теги: на новой странице не остаётся хвостов старой.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
    private readonly document = inject(DOCUMENT);
    private readonly title = inject(Title);
    private readonly meta = inject(Meta);
    private readonly environment = inject(ENVIRONMENT);
    private readonly languageStore = inject(LanguageStore);
    private readonly serverSiteUrl = inject(SERVER_SITE_URL);
    private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    /** Запрос SSR (на сервере); в браузере и при пререндере — null */
    private readonly request = inject(REQUEST, { optional: true });

    /**
     * Публичный адрес сайта. Браузер — origin страницы (всегда верный домен и https).
     * Сервер — SITE_URL окружения SSR → siteUrl из сборки → адрес самого запроса
     * (ng serve локально: ни SITE_URL, ни siteUrl в dev-окружении нет).
     */
    origin(): string {
        const origin = this.isBrowser
            ? this.document.location?.origin
            : (this.serverSiteUrl ?? this.environment.siteUrl ?? this.requestOrigin());
        return (origin ?? '').replace(/\/+$/, '');
    }

    private requestOrigin(): string | undefined {
        try {
            return this.request ? new URL(this.request.url).origin : undefined;
        } catch {
            return undefined;
        }
    }

    absoluteUrl(path: string): string {
        return canonicalUrl(this.origin(), path);
    }

    /** Адрес ресурса API (og-картинки) — абсолютный, как требуют og:image и twitter:image */
    apiUrl(path: string): string {
        return absoluteApiUrl(this.origin(), this.environment.apiUrl, path);
    }

    setPage(page: SeoPage): void {
        const url = this.absoluteUrl(page.path);
        const description = clampDescription(page.description);
        const imagePath = this.environment.demoMode ? null : page.image;
        const image = imagePath
            ? /^https?:\/\//i.test(imagePath)
                ? imagePath
                : this.apiUrl(imagePath)
            : null;

        const title = this.environment.demoMode
            ? page.title.replace(/ngalg/gi, 'CourseHub')
            : page.title;
        this.title.setTitle(title);
        this.setName('description', description);
        const robots = this.environment.demoMode
            ? 'noindex, nofollow'
            : page.noindex
              ? 'noindex, follow'
              : 'index, follow';
        this.setName('robots', robots);

        this.setProperty('og:site_name', this.environment.demoMode ? 'CourseHub' : SITE_NAME);
        this.setProperty('og:type', page.type ?? 'website');
        this.setProperty('og:title', title);
        this.setProperty('og:description', description);
        this.setProperty('og:url', url);
        this.setProperty('og:locale', ogLocale(this.languageStore.lang()));

        this.setName('twitter:card', image ? 'summary_large_image' : 'summary');
        this.setName('twitter:title', title);
        this.setName('twitter:description', description);

        if (image) {
            this.setProperty('og:image', image);
            this.setProperty('og:image:width', String(OG_IMAGE_SIZE.width));
            this.setProperty('og:image:height', String(OG_IMAGE_SIZE.height));
            this.setProperty('og:image:alt', page.title);
            this.setName('twitter:image', image);
        } else {
            for (const property of [
                'og:image',
                'og:image:width',
                'og:image:height',
                'og:image:alt',
            ]) {
                this.meta.removeTag(`property="${property}"`);
            }
            this.meta.removeTag('name="twitter:image"');
        }

        this.setCanonical(url);
        this.setJsonLd(this.environment.demoMode ? null : (page.jsonLd ?? null));
    }

    private setName(name: string, content: string): void {
        this.meta.updateTag({ name, content }, `name="${name}"`);
    }

    private setProperty(property: string, content: string): void {
        this.meta.updateTag({ property, content }, `property="${property}"`);
    }

    private setCanonical(url: string): void {
        const head = this.document.head;
        let link = head.querySelector<HTMLLinkElement>(CANONICAL_SELECTOR);
        if (!link) {
            link = this.document.createElement('link');
            link.setAttribute('rel', 'canonical');
            head.appendChild(link);
        }
        link.setAttribute('href', url);
    }

    private setJsonLd(data: Record<string, unknown> | null): void {
        const existing = this.document.getElementById(JSON_LD_ID);
        if (!data) {
            existing?.remove();
            return;
        }
        const script = existing ?? this.document.createElement('script');
        script.id = JSON_LD_ID;
        script.setAttribute('type', 'application/ld+json');
        // textContent, не innerHTML: разметка не интерпретируется, а «<» уже экранирован
        script.textContent = serializeJsonLd(data);
        if (!existing) this.document.head.appendChild(script);
    }
}
