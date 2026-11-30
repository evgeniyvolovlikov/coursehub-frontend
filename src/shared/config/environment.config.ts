import { InjectionToken, Provider, inject } from '@angular/core';

import * as z from 'zod';

/**
 * Окружение валидируется на старте: опечатка в apiUrl (например, завершающий «/»
 * даст `//api/...`) должна ронять bootstrap с понятной ошибкой, а не всплывать 404-ми.
 */
export const EnvironmentSchema = z.object({
    production: z.boolean(),
    /** Публичное портфолио на синтетических данных; не равно production-оптимизациям. */
    demoMode: z.boolean().optional(),
    /** Только для изолированного демо API; обычная сборка не показывает покупку. */
    demoPurchase: z.boolean().optional(),
    apiUrl: z
        .string()
        .min(1)
        .refine((url) => !url.endsWith('/'), 'apiUrl не должен заканчиваться на «/»'),
    /**
     * Публичный адрес сайта для canonical, og:url и sitemap: https://example.com (без «/» в конце).
     * Не задан — берётся origin текущей страницы (на сервере — адрес запроса).
     */
    siteUrl: z
        .url()
        .refine((url) => !url.endsWith('/'), 'siteUrl не должен заканчиваться на «/»')
        .optional(),
});

export type Environment = z.infer<typeof EnvironmentSchema>;
/** @deprecated оставлен для совместимости импортов; используйте Environment */
export type EnvironmentToken = Environment;

export const ENVIRONMENT = new InjectionToken<Environment>('ENVIRONMENT');

/** В Storybook и изолированных UI-тестах без окружения сохраняем обычное поведение. */
export function injectDemoMode(): boolean {
    return inject(ENVIRONMENT, { optional: true })?.demoMode === true;
}

export function provideEnvironment(raw: unknown): Provider {
    const parsed = EnvironmentSchema.safeParse(raw);
    if (!parsed.success) {
        throw new Error(`Некорректная конфигурация окружения: ${z.prettifyError(parsed.error)}`);
    }
    return { provide: ENVIRONMENT, useValue: Object.freeze(parsed.data) };
}
