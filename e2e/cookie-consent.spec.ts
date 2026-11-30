import { type Page, expect, test } from '@playwright/test';

/** Пачка событий аналитики уходит раз в 10 с — ждём с запасом */
const FLUSH_WAIT_MS = 12_000;

function countAnalyticsRequests(page: Page): () => number {
    let count = 0;
    page.on('request', (request) => {
        if (request.url().includes('/api/analytics/events')) count += 1;
    });
    return () => count;
}

/**
 * Статистика уходит на сервер только после «Принять» в баннере cookie (152-ФЗ).
 * До ответа события ждут в памяти вкладки, после «Только необходимые» — выбрасываются.
 */
test.describe('согласие на cookie и статистика', () => {
    test.slow();

    test('до ответа статистика не отправляется, после «Принять» — отправляется', async ({
        page,
    }) => {
        const sent = countAnalyticsRequests(page);
        await page.goto('/');

        await page.waitForTimeout(FLUSH_WAIT_MS);
        expect(sent()).toBe(0);

        const request = page.waitForRequest('**/api/analytics/events', {
            timeout: FLUSH_WAIT_MS,
        });
        await page.getByRole('button', { name: 'Принять' }).click();
        await request;
    });

    test('«Только необходимые» — статистика не отправляется', async ({ page }) => {
        const sent = countAnalyticsRequests(page);
        await page.goto('/');

        await page.getByRole('button', { name: 'Только необходимые' }).click();
        await page.goto('/legal/privacy');
        await page.waitForTimeout(FLUSH_WAIT_MS);

        expect(sent()).toBe(0);
    });
});
