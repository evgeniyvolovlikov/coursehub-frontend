import { Injectable } from '@angular/core';

import type { Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, from, map } from 'rxjs';

import { DEFAULT_LANG, type TranslationImports, isLang } from './i18n.config';

/** Общие словари: shared UI, layout, ошибки. Ключи страниц — в их scope'ах */
const GLOBAL_TRANSLATIONS: TranslationImports = {
    ru: () => import('./translations/ru.json'),
    en: () => import('./translations/en.json'),
    zh: () => import('./translations/zh.json'),
};

@Injectable({ providedIn: 'root' })
export class BundledTranslationLoader implements TranslocoLoader {
    getTranslation(lang: string): Observable<Translation> {
        const load = GLOBAL_TRANSLATIONS[isLang(lang) ? lang : DEFAULT_LANG];
        return from(load()).pipe(map((module) => module.default));
    }
}
