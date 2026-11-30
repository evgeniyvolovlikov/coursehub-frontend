import { registerLocaleData } from '@angular/common';
import localeEn from '@angular/common/locales/en';
import localeRu from '@angular/common/locales/ru';
import localeZh from '@angular/common/locales/zh';
import {
    type EnvironmentProviders,
    inject,
    isDevMode,
    makeEnvironmentProviders,
    provideAppInitializer,
} from '@angular/core';

import { provideTransloco } from '@jsverse/transloco';
import { provideTranslocoMessageformat } from '@jsverse/transloco-messageformat';

import { DEFAULT_LANG, ENABLED_LANGS, LANGS } from './i18n.config';
import { BundledTranslationLoader } from './i18n.loader';
import { LanguageStore } from './language.store';

/**
 * Данные локалей для DatePipe/DecimalPipe/CurrencyPipe: без регистрации
 * `date: 'long' : undefined : 'ru'` бросит ошибку «Missing locale data».
 */
registerLocaleData(localeRu);
registerLocaleData(localeEn);
registerLocaleData(localeZh);

/** Всё про i18n — одним вызовом в app.config.ts */
export function provideI18n(): EnvironmentProviders {
    return makeEnvironmentProviders([
        provideTransloco({
            config: {
                // Только включённые: выключенный язык нельзя активировать даже вручную
                availableLangs: [...ENABLED_LANGS],
                defaultLang: DEFAULT_LANG,
                // Нет ключа в en/zh — показываем русский текст, а не 'lesson.title'
                fallbackLang: DEFAULT_LANG,
                missingHandler: {
                    useFallbackTranslation: true,
                    logMissingKey: isDevMode(),
                },
                // Смена языка без перезагрузки страницы
                reRenderOnLangChange: true,
                prodMode: !isDevMode(),
            },
            loader: BundledTranslationLoader,
        }),
        // ICU-синтаксис: русская плюрализация (one/few/many/other), select, вложенные параметры
        provideTranslocoMessageformat({ locales: [...LANGS] }),
        provideAppInitializer(() => inject(LanguageStore).init()),
    ]);
}
