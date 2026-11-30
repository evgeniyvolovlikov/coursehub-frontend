import {
    EnvironmentProviders,
    Provider,
    importProvidersFrom,
    provideZonelessChangeDetection,
} from '@angular/core';

import { TranslocoTestingModule } from '@jsverse/transloco';
import { provideTranslocoMessageformat } from '@jsverse/transloco-messageformat';

import lessonRu from '@entities/lesson/i18n/ru.json';

import { provideEnvironment } from '@shared/config/environment.config';
import { DEFAULT_LANG } from '@shared/i18n';
import ru from '@shared/i18n/translations/ru.json';

/**
 * Провайдеры, которые unit-test builder добавляет в КАЖДЫЙ TestBed (angular.json → providersFile).
 *
 * - zoneless: приложение работает без zone.js (app.config.ts), тесты должны вести себя так же;
 * - ENVIRONMENT: BaseApiService и интерцептор инжектят его при создании;
 * - Transloco: синхронные русские словари (preloadLangs) — тесты проверяют настоящий текст,
 *   а не ключи, и не ждут ленивой загрузки. Scope'ы — ключом '<scope>/<lang>'.
 */
const testProviders: (Provider | EnvironmentProviders)[] = [
    provideZonelessChangeDetection(),
    provideEnvironment({ production: false, apiUrl: '/api' }),
    importProvidersFrom(
        TranslocoTestingModule.forRoot({
            langs: { ru, 'lesson/ru': lessonRu },
            translocoConfig: { availableLangs: [DEFAULT_LANG], defaultLang: DEFAULT_LANG },
            preloadLangs: true,
        }),
    ),
    provideTranslocoMessageformat({ locales: DEFAULT_LANG }),
];

export default testProviders;
