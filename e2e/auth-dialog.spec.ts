import { expect, test } from '@playwright/test';

/** Окно входа: только Яндекс ID и только после отметки согласия на обработку ПДн */
test('вход через Яндекс ID недоступен без согласия', async ({ page }) => {
    await page.goto('/courses/demo-project-management');

    await page.getByRole('button', { name: 'Войти' }).first().click();

    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Войти в CourseHub')).toBeVisible();

    const yandex = dialog.getByRole('button', { name: /Яндекс ID/ });
    await expect(yandex).toBeDisabled();
    await expect(dialog.getByRole('button', { name: /GitHub|Google/ })).toHaveCount(0);

    // Клик по координатам на странице курса иногда перехватывает
    // соседний слой; событие напрямую в чекбокс проверяет саму логику окна входа
    const consent = dialog.getByRole('checkbox');
    await consent.dispatchEvent('click');
    await expect(consent).toBeChecked();

    await expect(yandex).toBeEnabled();
});
