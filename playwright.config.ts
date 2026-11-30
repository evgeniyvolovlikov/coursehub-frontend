import { defineConfig, devices } from '@playwright/test';

/**
 * E2E на продакшен-сборке: SSR-сервер из dist (как на проде) и мок-API вместо бэкенда.
 * Перед запуском нужна сборка: npm run build:prod (в CI — отдельный шаг).
 */
const MOCK_API_PORT = 3999;
const APP_PORT = 4100;
const BASE_URL = `http://localhost:${APP_PORT}`;

export default defineConfig({
    testDir: './e2e',
    fullyParallel: true,
    forbidOnly: !!process.env['CI'],
    retries: process.env['CI'] ? 1 : 0,
    reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
    use: {
        baseURL: BASE_URL,
        locale: 'ru-RU',
        trace: 'retain-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: [
        {
            command: 'node e2e/mock-api.ts',
            url: `http://localhost:${MOCK_API_PORT}/api/health`,
            env: { MOCK_API_PORT: String(MOCK_API_PORT) },
            reuseExistingServer: !process.env['CI'],
        },
        {
            command: 'node dist/ngalg/server/server.mjs',
            url: BASE_URL,
            env: {
                PORT: String(APP_PORT),
                API_INTERNAL_URL: `http://localhost:${MOCK_API_PORT}/api`,
                SSR_ALLOWED_HOSTS: 'localhost',
                SITE_URL: BASE_URL,
                SSR_API_PROXY: 'on',
            },
            reuseExistingServer: !process.env['CI'],
        },
    ],
});
