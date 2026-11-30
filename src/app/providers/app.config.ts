import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
    ApplicationConfig,
    ErrorHandler,
    inject,
    provideAppInitializer,
    provideBrowserGlobalErrorListeners,
    provideZonelessChangeDetection,
} from '@angular/core';
import {
    provideClientHydration,
    withEventReplay,
    withHttpTransferCacheOptions,
} from '@angular/platform-browser';
import {
    TitleStrategy,
    provideRouter,
    withComponentInputBinding,
    withInMemoryScrolling,
    withPreloading,
} from '@angular/router';

import type { Observable } from 'rxjs';

import { UserStore } from '@entities/user';

import { apiInterceptor } from '@shared/api/api.interceptor';
import { provideEnvironment } from '@shared/config/environment.config';
import { TranslatedTitleStrategy, provideI18n } from '@shared/i18n';
import { GlobalErrorHandler } from '@shared/lib/errors/global-error-handler';
import { PROGRESS_SESSION } from '@shared/lib/progress';

import { environment } from '../../environments/environment';
import { ensureUserLoaded } from '../guards/ensure-user-loaded';
import { APP_ROUTES } from '../routes/app.routes';
import { FlaggedPreloading } from './flagged-preloading';

/**
 * Ответы, которые нельзя передавать из SSR в браузер: они зависят от пользователя.
 * Сервер их и не запрашивает (рендерит гостя), фильтр — страховка от будущих правок.
 */
const PERSONAL_REQUEST =
    /\/(profile\/me|courses\/me\/(owned|library)|courses\/moderation\/pending|notifications|certificates\/me|certificate\/me|resume|position|progress|newsletter)(\/|\?|$)/;

export const appConfig: ApplicationConfig = {
    providers: [
        // Окружение валидируется Zod-схемой: битый apiUrl роняет bootstrap с понятным текстом
        provideEnvironment(environment),

        provideBrowserGlobalErrorListeners(),
        // Централизованный обработчик необработанных ошибок (тост + точка для телеметрии)
        { provide: ErrorHandler, useClass: GlobalErrorHandler },

        provideZonelessChangeDetection(),
        provideRouter(
            APP_ROUTES,
            withComponentInputBinding(),
            withInMemoryScrolling({
                scrollPositionRestoration: 'enabled',
                anchorScrolling: 'enabled',
            }),
            // Чанк страницы курса качается в фоне, пока студент читает лендинг
            withPreloading(FlaggedPreloading),
        ),
        // title маршрутов — ключи словаря: вкладка браузера на языке интерфейса
        { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
        provideHttpClient(withFetch(), withInterceptors([apiInterceptor])),
        /**
         * Гидратация SSR-разметки вместо перерисовки. GET-ответы сервера переезжают
         * в браузер (transfer cache) — клиент не повторяет запросы при загрузке.
         * withEventReplay: клик, сделанный до загрузки JS, не теряется.
         * Без SSR (вошедшим отдаётся клиентская сборка) просто ничего не делает.
         */
        ...(environment.demoMode
            ? []
            : [
                  provideClientHydration(
                      withEventReplay(),
                      withHttpTransferCacheOptions({
                          filter: (req) => !PERSONAL_REQUEST.test(req.url),
                      }),
                  ),
              ]),
        provideI18n(),

        /**
         * Прогрев сессии параллельно с bootstrap. Намеренно НЕ возвращаем Observable:
         * блокировать первый рендер сетевым запросом не нужно — гварды сами ждут
         * ensureUserLoaded(), а UserStore делит один in-flight запрос на всех.
         */
        provideAppInitializer(() => {
            inject(UserStore).load().subscribe();
        }),
        // Прогресс уроков: вошедшему — с сервера, гостю — из браузера (ждёт загрузки сессии)
        {
            provide: PROGRESS_SESSION,
            useFactory: (): (() => Observable<boolean>) => {
                const store = inject(UserStore);
                return () => ensureUserLoaded(store);
            },
        },
    ],
};
