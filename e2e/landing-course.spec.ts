import { expect, test } from '@playwright/test';

/** Главный путь гостя: лендинг → курс → первый урок */
test.describe('лендинг и курс', () => {
    test('лендинг описывает платформу и открывает каталог', async ({ page }) => {
        await page.goto('/');

        await expect(page.getByRole('heading', { level: 1 })).toContainText('свои онлайн-курсы');

        await expect(page.getByText('Демонстрационный проект', { exact: false })).toBeVisible();
        await page.getByRole('link', { name: 'Каталог курсов' }).first().click();

        await expect(page).toHaveURL(/\/courses$/);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Каталог курсов');
    });

    test('каталог содержит опубликованный курс и ведёт на его страницу', async ({ page }) => {
        await page.goto('/courses');

        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Каталог курсов');
        await expect(
            page.getByRole('heading', { name: 'Основы управления проектами' }),
        ).toBeVisible();
        await expect(
            page.getByRole('heading', { name: 'Основы дизайна интерфейсов' }),
        ).toBeVisible();
        await page.getByRole('link', { name: 'Открыть курс' }).first().click();
        await expect(page).toHaveURL(/\/courses\/demo-project-management/);
    });

    test('текстовый урок доступен без видео', async ({ page }) => {
        await page.goto('/courses/demo-project-management');
        await expect(page.getByText('Привет', { exact: true })).toBeVisible();
    });

    test('незаписанный урок помечен «Готовится»', async ({ page }) => {
        await page.goto('/courses/demo-project-management');

        await expect(page.getByText('Урок без секции').first()).toBeVisible();
        await expect(page.getByText('Готовится').first()).toBeVisible();
    });

    test('страница курса рендерится на сервере: контент есть в HTML до JavaScript', async ({
        request,
    }) => {
        const response = await request.get('/courses/demo-project-management');
        expect(response.ok()).toBe(true);
        expect(await response.text()).toContain('Введение');
    });
});
