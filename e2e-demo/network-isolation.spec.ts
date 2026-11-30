import { expect, test } from '@playwright/test';

test('normal demo usage stays local under the Vercel CSP', async ({ page }) => {
    const unexpected: string[] = [];
    const violations: string[] = [];
    await page.exposeFunction('recordDemoViolation', (directive: string, blockedURI: string) => {
        violations.push(`${directive}: ${blockedURI}`);
    });
    await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
            const report = (
                window as unknown as {
                    recordDemoViolation: (directive: string, blockedURI: string) => Promise<void>;
                }
            ).recordDemoViolation;
            void report(event.effectiveDirective, event.blockedURI);
        });
    });
    page.on('request', (request) => {
        const url = new URL(request.url());
        if (
            url.origin !== 'http://127.0.0.1:4173' ||
            /^\/api(?:\/|$)/.test(url.pathname) ||
            !['GET', 'HEAD'].includes(request.method())
        ) {
            unexpected.push(request.url());
        }
    });
    const response = await page.goto('/');
    const policy = response?.headers()['content-security-policy'];
    expect(policy).toContain("connect-src 'none'");
    expect(policy).toContain("font-src 'self' data:;");
    await expect(page.getByRole('heading', { level: 1 })).toContainText('вашего курса');
    await expect(page.locator('app-icon svg').first()).toBeVisible();
    await page.getByRole('banner').getByRole('button', { name: 'Войти', exact: true }).click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Администратор', exact: true })
        .click();
    await page.goto('/account/settings');
    const editor = page.locator('app-demo-site-content');
    await editor
        .locator('app-input[formcontrolname="brand"] input')
        .fill('Synthetic security test');
    await editor.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await page.reload();
    await expect(editor.locator('app-input[formcontrolname="brand"] input')).toHaveValue(
        'Synthetic security test',
    );
    for (const [route, selector] of [
        ['/articles/create', 'app-article-management-list'],
        ['/account/courses', '.catalog__card'],
        ['/account/analytics', 'app-analytics-page'],
        ['/account/newsletter', 'app-newsletter-admin-page'],
        ['/account/support-inbox', 'app-support-admin-page'],
        ['/courses/demo-project-management', 'app-course-lesson-content'],
    ]) {
        await page.goto(route!);
        await expect(page.locator(selector!).first()).toBeVisible();
    }
    expect(unexpected).toEqual([]);
    expect(violations).toEqual([]);
});

test('CSP rejects native fetch, XHR and beacon even if application transport is bypassed', async ({
    page,
}) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const result = await page.evaluate(async () => {
        const violations: string[] = [];
        document.addEventListener('securitypolicyviolation', (event) => {
            if (event.effectiveDirective === 'connect-src') violations.push(event.blockedURI);
        });
        const sameOrigin = await fetch('/api/privacy-probe', { method: 'POST', body: 'DEMO' }).then(
            () => false,
            () => true,
        );
        const external = await fetch('https://example.invalid/privacy-probe', {
            method: 'POST',
            body: 'DEMO',
        }).then(
            () => false,
            () => true,
        );
        const xhr = await new Promise<boolean>((resolve) => {
            const request = new XMLHttpRequest();
            request.open('POST', '/privacy-probe');
            request.onerror = () => resolve(true);
            request.onload = () => resolve(false);
            request.send('DEMO');
        });
        navigator.sendBeacon('/beacon-probe', 'DEMO');
        return { sameOrigin, external, xhr, violations };
    });
    expect(result.sameOrigin).toBe(true);
    expect(result.external).toBe(true);
    expect(result.xhr).toBe(true);
    expect(result.violations.length).toBeGreaterThanOrEqual(1);
});
