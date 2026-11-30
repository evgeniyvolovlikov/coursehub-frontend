import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

import * as z from 'zod';

import type { Lang } from '../i18n/i18n.config';
import { type DemoScenario, readDemoScenario, scenarioStorageKey } from './demo-scenario.config';
import { injectDemoMode } from './environment.config';

export const DEMO_SITE_CONTENT_KEY = 'coursehub.demo.site-content.v1';

const field = (max: number): z.ZodString => z.string().trim().max(max);

export const DemoSiteCopySchema = z.strictObject({
    brand: field(60),
    title: field(120),
    subtitle: field(500),
    author: field(100),
    biography: field(1000),
    primaryCta: field(80),
    faqQuestion: field(200),
    faqAnswer: field(1000),
});

export type DemoSiteCopy = z.infer<typeof DemoSiteCopySchema>;

const ContentSchema = z.strictObject({
    ru: DemoSiteCopySchema.optional(),
    en: DemoSiteCopySchema.optional(),
    zh: DemoSiteCopySchema.optional(),
});

type SiteContent = z.infer<typeof ContentSchema>;

export const EMPTY_DEMO_SITE_COPY: Readonly<DemoSiteCopy> = Object.freeze({
    brand: '',
    title: '',
    subtitle: '',
    author: '',
    biography: '',
    primaryCta: '',
    faqQuestion: '',
    faqAnswer: '',
});

const SAMPLE_COPY: Readonly<Record<Lang, Readonly<DemoSiteCopy>>> = {
    ru: {
        ...EMPTY_DEMO_SITE_COPY,
        title: 'Основы управления проектами',
        subtitle: 'Пример учебного курса: постановка цели, декомпозиция, планирование и приёмка.',
    },
    en: {
        ...EMPTY_DEMO_SITE_COPY,
        title: 'Project management fundamentals',
        subtitle: 'Sample course: goals, task breakdown, planning and acceptance.',
    },
    zh: {
        ...EMPTY_DEMO_SITE_COPY,
        title: '项目管理基础',
        subtitle: '示例课程：目标设定、任务分解、计划和验收。',
    },
};

export function readDemoSiteContent(
    storage: Pick<Storage, 'getItem'> | null,
    scenario: DemoScenario = readDemoScenario(storage),
): SiteContent {
    try {
        const raw = storage?.getItem(scenarioStorageKey(DEMO_SITE_CONTENT_KEY, scenario));
        const parsed = ContentSchema.safeParse(raw ? JSON.parse(raw) : {});
        return parsed.success ? parsed.data : {};
    } catch {
        return {};
    }
}

/** Локальный предпросмотр шаблона, не конфигурация настоящего сайта клиента. */
@Injectable({ providedIn: 'root' })
export class DemoSiteContentStore {
    private readonly enabled = injectDemoMode();
    private readonly document = inject(DOCUMENT);
    private readonly scenario = this.enabled ? readDemoScenario(this.storage()) : 'template';
    private readonly state = signal<SiteContent>(
        this.enabled ? readDemoSiteContent(this.storage(), this.scenario) : {},
    );

    copy(lang: Lang): Readonly<DemoSiteCopy> {
        return (
            this.state()[lang] ??
            (this.scenario === 'sample' ? SAMPLE_COPY[lang] : EMPTY_DEMO_SITE_COPY)
        );
    }

    save(lang: Lang, input: unknown): boolean {
        if (!this.enabled) return false;
        const parsed = DemoSiteCopySchema.safeParse(input);
        if (!parsed.success) return false;
        const next = { ...this.state(), [lang]: parsed.data };
        try {
            const storage = this.storage();
            if (!storage) return false;
            storage.setItem(
                scenarioStorageKey(DEMO_SITE_CONTENT_KEY, this.scenario),
                JSON.stringify(next),
            );
            this.state.set(next);
            return true;
        } catch {
            return false;
        }
    }

    private storage(): Storage | null {
        try {
            return this.document.defaultView?.localStorage ?? null;
        } catch {
            return null;
        }
    }
}
