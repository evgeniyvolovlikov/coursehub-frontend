import { expect, test } from '@playwright/test';

const DOCUMENTS = [
    ['privacy', 'Политика обработки персональных данных'],
    ['consent', 'Согласие на обработку персональных данных'],
    ['publication', 'Согласие на распространение персональных данных'],
    ['terms', 'Пользовательское соглашение'],
    ['cookies', 'Политика использования cookie'],
] as const;

/** Юридические страницы: пререндер, доступны без JavaScript */
test.describe('юридические документы', () => {
    for (const [id, title] of DOCUMENTS) {
        test(`/legal/${id} — «${title}»`, async ({ page }) => {
            await page.goto(`/legal/${id}`);

            await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
        });
    }

    test('/legal без документа ведёт на политику', async ({ page }) => {
        await page.goto('/legal');

        await expect(page).toHaveURL(/\/legal\/privacy$/);
    });
});
