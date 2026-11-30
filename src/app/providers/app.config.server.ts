import { type ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { SERVER_API_BASE } from '@shared/api/server-api-base';
import { SERVER_SITE_URL } from '@shared/lib/seo';
import { type IconName, SERVER_ICON_SOURCE } from '@shared/ui/icon';

import { SERVER_ROUTES } from '../routes/app.routes.server';
import { appConfig } from './app.config';

/**
 * Где лежат SVG-иконки: в сборке — dist/ngalg/browser/icons (рядом с server/),
 * в ng serve — public/icons исходников. Берётся первый каталог, где файл нашёлся.
 */
const ICON_DIRS = [
    join(import.meta.dirname, '..', 'browser', 'icons'),
    join(process.cwd(), 'public', 'icons'),
];

const iconCache = new Map<IconName, Promise<string>>();

async function readIcon(name: IconName): Promise<string> {
    for (const dir of ICON_DIRS) {
        try {
            return await readFile(join(dir, `${name}.svg`), 'utf8');
        } catch {
            /* нет в этом каталоге — пробуем следующий */
        }
    }
    throw new Error(`Иконка ${name} не найдена`);
}

/** Иконки неизменны между запросами: читаем каждую один раз на процесс */
function serverIcon(name: IconName): Promise<string> {
    let cached = iconCache.get(name);
    if (!cached) {
        cached = readIcon(name).catch((error: unknown) => {
            iconCache.delete(name);
            throw error;
        });
        iconCache.set(name, cached);
    }
    return cached;
}

/**
 * Адрес бэкенда для запросов SSR: в Docker — http://backend:3000/api, локально по
 * умолчанию — http://localhost:3000/api (как в server.ts). Относительный /api на сервере
 * ушёл бы в сам SSR-сервер.
 */
const apiInternalUrl = (process.env['API_INTERNAL_URL'] ?? 'http://localhost:3000/api').replace(
    /\/+$/,
    '',
);

/** Публичный адрес сайта для canonical/og: https://<DOMAIN> (docker-compose) */
const siteUrl = process.env['SITE_URL']?.trim().replace(/\/+$/, '') || null;

const serverConfig: ApplicationConfig = {
    providers: [
        provideServerRendering(withRoutes(SERVER_ROUTES)),
        { provide: SERVER_API_BASE, useValue: apiInternalUrl },
        { provide: SERVER_SITE_URL, useValue: siteUrl },
        { provide: SERVER_ICON_SOURCE, useValue: serverIcon },
    ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
