import { Injectable, type Signal, computed, inject, linkedSignal, resource } from '@angular/core';
import type { ResolveFn } from '@angular/router';

import { DemoSiteContentStore } from '@shared/config/demo-site-content.store';
import { injectDemoMode } from '@shared/config/environment.config';
import { type Lang, LanguageStore } from '@shared/i18n';

import type { LandingDictionary } from '../landing.types';
import { LANDING_RU } from './landing.ru';
import { templateLandingCopy } from './template-landing.copy';

/**
 * Словари лендинга — типизированные TS-модули, а не JSON в scope Transloco:
 * в лендинге не строки интерфейса, а структурированный контент (программа, FAQ, сравнения).
 * Интерфейс LandingDictionary гарантирует, что ни один язык не забудет пункт — иначе не соберётся.
 *
 * Русский (язык по умолчанию и fallback) — в чанке лендинга, en/zh — отдельными чанками.
 * Record<Lang, …>: добавите язык в LANGS — TypeScript потребует словарь и здесь.
 */
const LOADERS: Readonly<Record<Lang, () => Promise<LandingDictionary>>> = {
    ru: () => Promise.resolve(LANDING_RU),
    en: () => import('./landing.en').then((m) => m.LANDING_EN),
    zh: () => import('./landing.zh').then((m) => m.LANDING_ZH),
};

const cache = new Map<Lang, LandingDictionary>([['ru', LANDING_RU]]);

interface LoadedDictionary {
    readonly lang: Lang;
    readonly dict: LandingDictionary;
}

const loadDictionary = async (lang: Lang): Promise<LoadedDictionary> => {
    const dict = cache.get(lang) ?? (await LOADERS[lang]());
    cache.set(lang, dict);
    return { lang, dict };
};

/**
 * Текст лендинга на активном языке. Язык не хранит сам — читает LanguageStore,
 * поэтому переключатель в шапке и настройки аккаунта управляют лендингом без доп. связей.
 */
@Injectable({ providedIn: 'root' })
export class LandingI18n {
    private readonly demoMode = injectDemoMode();
    private readonly siteContent = inject(DemoSiteContentStore);
    private readonly lang = inject(LanguageStore).lang;

    private readonly loaded = resource({
        params: () => this.lang(),
        loader: ({ params }) => loadDictionary(params),
    });

    /**
     * Пока чанк нового языка грузится, остаётся предыдущий текст, а не пустая страница.
     * Сверяем lang результата: устаревший ответ от прошлого языка не применится.
     */
    private readonly dictionary: Signal<LandingDictionary> = linkedSignal<
        { lang: Lang; loaded: LoadedDictionary | undefined },
        LandingDictionary
    >({
        source: () => ({
            lang: this.lang(),
            loaded: this.loaded.hasValue() ? this.loaded.value() : undefined,
        }),
        computation: ({ lang, loaded }, previous) =>
            (loaded?.lang === lang ? loaded.dict : cache.get(lang)) ??
            previous?.value ??
            LANDING_RU,
    }).asReadonly();

    readonly t: Signal<LandingDictionary> = computed(() => {
        const dictionary = this.dictionary();
        return this.demoMode
            ? templateLandingCopy(dictionary, this.lang(), this.siteContent.copy(this.lang()))
            : dictionary;
    });

    /** Догрузить словарь активного языка заранее — для resolver маршрута */
    async preload(): Promise<void> {
        try {
            await loadDictionary(this.lang());
        } catch {
            // Чанк не загрузился (сеть) — не блокируем навигацию, страница откроется на русском
        }
    }
}

/**
 * Необязательный resolver страницы лендинга: при сохранённом en/zh страница
 * откроется сразу на нём, без кадра на русском.
 *
 *   { path: '', component: LandingPageComponent, resolve: { i18n: landingI18nResolver } }
 */
export const landingI18nResolver: ResolveFn<void> = () => inject(LandingI18n).preload();
