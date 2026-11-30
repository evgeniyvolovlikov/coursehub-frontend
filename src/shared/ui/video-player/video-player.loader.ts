import { DOCUMENT, InjectionToken, inject } from '@angular/core';

import type { Lang } from '../../../shared/i18n';

/** Тип фабрики video.js без статического импорта: сама библиотека грузится лениво */
export type VideoJs = typeof import('video.js').default;

export interface VideoJsRuntime {
    readonly videojs: VideoJs;
    /** Регистрирует словарь video.js для языка интерфейса и возвращает его код в video.js */
    loadLanguage(lang: Lang): Promise<string>;
}

/**
 * Глобальная тема плеера: video-js.css + переопределения на токенах проекта.
 * Собирается отдельным бандлом (angular.json → styles, bundleName: "video-player", inject: false)
 * и подключается только при первом показе плеера, а не на каждой странице.
 */
const STYLESHEET_HREF = 'video-player.css';
const STYLESHEET_ATTR = 'data-video-player-styles';

/** Коды языков video.js: у китайского — регион, английский встроен */
const VJS_LANG: Readonly<Record<Lang, string>> = { ru: 'ru', en: 'en', zh: 'zh-CN' };

interface LanguageModule {
    default: Record<string, string>;
}

const LANGUAGE_LOADERS: Readonly<Record<Lang, (() => Promise<LanguageModule>) | null>> = {
    ru: () => import('video.js/dist/lang/ru.json') as Promise<LanguageModule>,
    en: null,
    zh: () => import('video.js/dist/lang/zh-CN.json') as Promise<LanguageModule>,
};

function ensureStylesheet(document: Document): void {
    if (document.head.querySelector(`link[${STYLESHEET_ATTR}]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(STYLESHEET_HREF, document.baseURI).href;
    link.setAttribute(STYLESHEET_ATTR, '');
    document.head.append(link);
}

let runtime: Promise<VideoJsRuntime> | null = null;

/**
 * video.js (~200 КБ gzip вместе с HLS-движком) загружается один раз и только в браузере.
 * Ошибка сети не кэшируется: следующий плеер попробует снова.
 */
function loadRuntime(document: Document): Promise<VideoJsRuntime> {
    runtime ??= (async (): Promise<VideoJsRuntime> => {
        ensureStylesheet(document);
        const { default: videojs } = await import('video.js');
        // Плагины регистрируются в том же экземпляре video.js при импорте
        await import('videojs-contrib-quality-levels');
        await import('videojs-hls-quality-selector');

        const registered = new Set<Lang>();
        return {
            videojs,
            async loadLanguage(lang: Lang): Promise<string> {
                const code = VJS_LANG[lang];
                const loader = LANGUAGE_LOADERS[lang];
                if (loader && !registered.has(lang)) {
                    videojs.addLanguage(code, (await loader()).default);
                    registered.add(lang);
                }
                return code;
            },
        };
    })().catch((error: unknown) => {
        runtime = null;
        throw error;
    });
    return runtime;
}

/** Токен — чтобы в тестах подменить video.js фейком и не тащить его в jsdom */
export const VIDEO_JS_LOADER = new InjectionToken<() => Promise<VideoJsRuntime>>(
    'VIDEO_JS_LOADER',
    {
        providedIn: 'root',
        factory: () => {
            const document = inject(DOCUMENT);
            return () => loadRuntime(document);
        },
    },
);
