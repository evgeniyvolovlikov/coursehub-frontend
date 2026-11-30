import {
    AngularNodeAppEngine,
    createNodeRequestHandler,
    isMainModule,
    writeResponseToNodeResponse,
} from '@angular/ssr/node';

import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');
/** Клиентская сборка без SSR — Angular кладёт её рядом, раз есть маршруты RenderMode.Client */
const csrIndex = join(browserDistFolder, 'index.csr.html');

const API_INTERNAL_URL = (process.env['API_INTERNAL_URL'] ?? 'http://localhost:3000/api').replace(
    /\/+$/,
    '',
);
/** Cookie access_token (HttpOnly, path=/) — бэкенд ставит при входе: значит, это вошедший */
const SESSION_COOKIE = /(?:^|;\s*)access_token=/;
/** Файлы с хэшем в имени (main-ABCD1234.js) не меняются никогда — кэш на год */
const HASHED_FILE = /-[A-Z0-9]{8}\.(?:js|css|mjs|woff2?)$/;

/**
 * Хосты, с которых SSR принимает запросы (защита Angular от подмены заголовка Host / SSRF).
 * Прод: SSR_ALLOWED_HOSTS=ngalg.dev,www.ngalg.dev — Caddy передаёт исходный Host.
 * Локально по умолчанию — localhost.
 */
const ALLOWED_HOSTS = (process.env['SSR_ALLOWED_HOSTS'] ?? 'localhost,127.0.0.1')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean);

const app = express();
const angularApp = new AngularNodeAppEngine({ allowedHosts: ALLOWED_HOSTS });

app.disable('x-powered-by');

/**
 * /api/* — прямо в бэкенд, ТОЛЬКО локально. Без прокси браузер на :4000 получал бы
 * вместо JSON HTML страницы, а SSR рендерил бы сам себя по кругу. Cookie и Set-Cookie
 * проходят как есть.
 *
 * В production прокси выключен (SSR_API_PROXY=off в docker-compose): /api забирает
 * Caddy раньше SSR. Отдельная переменная, а не NODE_ENV: сборщик может подставить
 * NODE_ENV при production-сборке, и прокси пропал бы и локально.
 * Заодно в проде нет предупреждения DEP0169 —
 * его печатает http-proxy (зависимость http-proxy-middleware), который внутри
 * использует устаревший url.parse(); на работу локального прокси это не влияет.
 */
if (process.env['SSR_API_PROXY'] !== 'off') {
    app.use(
        createProxyMiddleware({
            target: new URL(API_INTERNAL_URL).origin,
            pathFilter: '/api',
            changeOrigin: false,
            xfwd: true,
        }),
    );
}

/** robots.txt и sitemap.xml строит бэкенд: он знает опубликованные курсы и адрес сайта */
app.get(['/robots.txt', '/sitemap.xml'], async (req, res, next) => {
    try {
        const upstream = await fetch(`${API_INTERNAL_URL}/seo${req.path}`);
        if (!upstream.ok) {
            res.sendStatus(upstream.status === 404 ? 404 : 502);
            return;
        }
        res.status(200)
            .type(upstream.headers.get('content-type') ?? 'text/plain')
            .set('Cache-Control', upstream.headers.get('cache-control') ?? 'public, max-age=3600')
            .send(await upstream.text());
    } catch (error) {
        next(error);
    }
});

app.use(
    express.static(browserDistFolder, {
        index: false,
        redirect: false,
        setHeaders: (res, filePath) => {
            res.setHeader(
                'Cache-Control',
                HASHED_FILE.test(filePath)
                    ? 'public, max-age=31536000, immutable'
                    : 'public, max-age=3600',
            );
        },
    }),
);

app.use((req, res, next) => {
    // Вошедшему — клиентская сборка, как до SSR: поисковикам его страницы не нужны,
    // а серверный HTML гостя ему не подходит (сервер не видит его сессию)
    if (SESSION_COOKIE.test(req.headers.cookie ?? '') && existsSync(csrIndex)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(csrIndex);
        return;
    }
    angularApp
        .handle(req)
        .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
        .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
    const port = Number(process.env['PORT'] ?? 4000);
    app.listen(port, (error?: Error) => {
        if (error) throw error;
        // eslint-disable-next-line no-console
        console.log(`SSR: http://localhost:${port}`);
    });
}

/** Для ng serve и сборки: Angular CLI вызывает этот обработчик сам */
export const reqHandler = createNodeRequestHandler(app);
