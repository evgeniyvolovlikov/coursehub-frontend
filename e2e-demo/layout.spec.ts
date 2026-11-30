import { type Page, expect, test } from '@playwright/test';

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
    await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
        .toBeLessThanOrEqual(1);
}

for (const theme of ['light', 'dark'] as const) {
    for (const width of [390, 1440]) {
        test(`admin layout fits ${width}px in ${theme} theme`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
            await page.goto('/');
            await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
            await page
                .getByRole('button', { name: 'Попробовать демо', exact: true })
                .scrollIntoViewIfNeeded();
            await expectNoHorizontalOverflow(page);
            await page
                .getByRole('banner')
                .getByRole('button', { name: 'Войти', exact: true })
                .click();
            await page
                .getByRole('dialog')
                .getByRole('button', { name: 'Администратор', exact: true })
                .click();

            await page.goto('/articles/create');
            const management = page.locator('app-article-management-list');
            const entries = management.locator('.article-management__entry');
            await expect(entries).toHaveCount(5);
            await expect(management.locator('.article-management__pagination')).toHaveCount(0);
            const first = entries.first();
            const actions = first.locator('.article-management__actions');
            await expect(actions).toBeVisible();
            await expect(actions).toHaveCSS('gap', '8px');
            await expect(management.locator('.article-management__list')).toHaveCSS('gap', '12px');
            const cardGap = await entries.evaluateAll(
                (elements) =>
                    elements[1]!.getBoundingClientRect().top -
                    elements[0]!.getBoundingClientRect().bottom,
            );
            expect(cardGap).toBeGreaterThanOrEqual(8);
            const buttonsSeparated = await actions.locator('a, button').evaluateAll((elements) => {
                const rects = elements.map((element) => element.getBoundingClientRect());
                return rects.every((rect, index) =>
                    rects
                        .slice(index + 1)
                        .every(
                            (next) =>
                                next.left - rect.right >= 7 ||
                                rect.left - next.right >= 7 ||
                                next.top - rect.bottom >= 7 ||
                                rect.top - next.bottom >= 7,
                        ),
                );
            });
            expect(buttonsSeparated).toBe(true);
            await expect(page.locator('app-manage-article .article-form')).toBeVisible();
            await expectNoHorizontalOverflow(page);

            const edit = first.locator('a[href$="/edit"]');
            await edit.click();
            await expect(page).toHaveURL(/\/articles\/[^/]+\/edit$/);
            await expect(page.locator('app-manage-article .article-form')).toBeVisible();
            await expectNoHorizontalOverflow(page);

            await page.goto('/account/settings');
            const settings = page.locator('app-demo-site-content');
            await expect(settings).toBeVisible();
            await expect(settings.locator('.site-content__actions')).toHaveCSS('gap', '8px');
            await expect(settings.locator('.site-content__form')).toHaveCSS('gap', '16px');
            await expectNoHorizontalOverflow(page);

            for (const [route, selector] of [
                ['/account/courses', '.catalog__card'],
                ['/account/analytics', 'app-analytics-page'],
                ['/account/newsletter', 'app-newsletter-admin-page'],
                ['/account/support-inbox', 'app-support-admin-page'],
                ['/account/support', 'app-account-support-page'],
                ['/account/overview', 'app-account-overview'],
                ['/courses/demo-project-management', 'app-course-lesson-content'],
            ]) {
                await page.goto(route!);
                await expect(page.locator(selector!).first()).toBeVisible();
                await expectNoHorizontalOverflow(page);
            }
        });
    }
}
