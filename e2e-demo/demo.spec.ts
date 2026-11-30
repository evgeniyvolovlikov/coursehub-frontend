import { expect, test } from '@playwright/test';

test('static template preview opens every lesson without purchase', async ({ page }) => {
    const unexpected: string[] = [];
    page.on('request', (request) => {
        const url = new URL(request.url());
        if (
            url.origin !== 'http://127.0.0.1:4173' ||
            url.pathname.startsWith('/api/') ||
            url.pathname === '/icons/ngalg-logo.svg' ||
            url.pathname === '/images/author.webp' ||
            url.pathname.startsWith('/images/articles/')
        ) {
            unexpected.push(request.url());
        }
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('вашего курса');
    await expect(
        page.getByText('Здесь будет презентационное видео', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Здесь будет фотография автора', { exact: true })).toBeVisible();
    await expect(page.locator('app-landing-footer')).toHaveCount(0);
    const footer = page.locator('app-demo-footer');
    await expect(footer).toHaveCount(1);
    await expect(footer.getByRole('link', { name: 'GitHub Frontend' })).toHaveAttribute(
        'href',
        'https://github.com/evgeniyvolovlikov/coursehub-frontend',
    );
    await expect(footer.getByRole('link', { name: 'GitHub Backend' })).toHaveAttribute(
        'href',
        'https://github.com/evgeniyvolovlikov/coursehub-backend',
    );
    await expect(footer.getByRole('link', { name: 'GitHub Deploy' })).toHaveAttribute(
        'href',
        'https://github.com/evgeniyvolovlikov/coursehub-deploy',
    );
    await expect(page.locator('#program .program__module')).toHaveCount(2);
    await expect(page.locator('#program .program__summary')).toContainText('4 урока · 20 мин');
    await expect(page.locator('#program .program__meta')).toHaveText([
        '2 урока · 10 мин',
        '2 урока · 10 мин',
    ]);
    await expect(page.locator('#price')).toContainText('XX XXX ₽');
    await expect(page.locator('app-cookie-consent-banner')).toHaveCount(0);
    await page.getByRole('link', { name: 'Посмотреть обучение', exact: true }).click();
    await expect(page).toHaveURL(/\/courses\/demo-project-management$/);
    const lesson = page.locator('app-lesson-card:visible').getByRole('button', {
        name: /4\. Название урока 4/,
    });
    await lesson.click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Название урока 4');
    await expect(page.getByText('Здесь будет ваш видеоурок', { exact: true })).toBeVisible();
    await expect(page.locator('app-video-player')).toHaveCount(0);
    await expect(
        page.getByText('Здесь будет ваш учебный материал.', { exact: true }),
    ).toBeVisible();

    await page.getByRole('banner').getByRole('button', { name: 'Войти', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('checkbox')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Студент', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/courses\/demo-project-management/);
    await page.goto('/account/overview');
    await expect(page.locator('app-course-progress-card')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Моя библиотека' })).toHaveCount(0);
    await page.reload();
    await expect(page.locator('app-course-progress-card')).toBeVisible();
    await page.goto('/courses');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: 'Профиль', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Сбросить демоданные', exact: true }).click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Сбросить демоданные', exact: true })
        .click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
        page.getByRole('banner').getByRole('button', { name: 'Войти', exact: true }),
    ).toBeVisible();
    expect(unexpected).toEqual([]);
});

test('admin manages the published template and sees media placeholders in editors', async ({
    page,
}) => {
    const unexpected: string[] = [];
    page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.origin !== 'http://127.0.0.1:4173' || url.pathname.startsWith('/api/')) {
            unexpected.push(request.url());
        }
    });
    await page.goto('/');
    await page.getByRole('banner').getByRole('button', { name: 'Войти', exact: true }).click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Администратор', exact: true })
        .click();
    await page.goto('/account/courses');
    await expect(page.getByRole('heading', { name: 'Управление курсами' })).toBeVisible();
    const course = page.locator('.catalog__card').filter({ hasText: 'Название вашего курса' });
    await expect(course).toBeVisible();
    await expect(
        page.locator('.catalog__card').filter({ hasText: 'Черновик вашего курса' }),
    ).toBeVisible();
    await course.getByRole('link', { name: 'Редактировать', exact: true }).click();
    await expect(page.locator('app-lesson-list')).toBeVisible();
    await page
        .getByRole('button', { name: 'Редактировать: Название урока 1', exact: true })
        .click();
    await expect(page.getByText('Здесь будет ваш видеоурок', { exact: true })).toBeVisible();
    await expect(page.locator('app-lesson-form-modal input[readonly]')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Отмена', exact: true }).click();
    await page.goto('/articles/00000000-0000-4000-8000-000000000601');
    await expect(page.getByText('Здесь будет ваше изображение', { exact: true })).toBeVisible();
    await page.goto('/account/courses');
    await page
        .locator('app-account-navigation')
        .getByRole('link', { name: 'Управление статьями', exact: true })
        .click();
    await expect(page).toHaveURL(/\/articles\/create$/);
    await expect(page.getByText('Здесь будет ваше изображение', { exact: true })).toBeVisible();
    await page.goto('/account/courses');
    await course.getByRole('button', { name: 'Удалить', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Отмена', exact: true }).click();
    await expect(course).toBeVisible();
    await course.getByRole('button', { name: 'Удалить', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Удалить', exact: true }).click();
    await expect(course).toHaveCount(0);
    await page.getByRole('button', { name: 'Сбросить демоданные', exact: true }).click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Сбросить демоданные', exact: true })
        .click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('вашего курса');
    expect(unexpected).toEqual([]);
});

test('admin creates, edits and deletes a course using the existing editor', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('banner').getByRole('button', { name: 'Войти', exact: true }).click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Администратор', exact: true })
        .click();
    await page.goto('/account/courses');
    await page.getByRole('link', { name: 'Создать курс', exact: true }).click();
    const form = page.locator('app-course-form');
    await form.locator('app-input[formcontrolname="title"] input').fill('Новый демокурс');
    await form.locator('app-input[formcontrolname="slug"] input').fill('release-demo-course');
    await form
        .locator('app-textarea[formcontrolname="description"] textarea')
        .fill('Описание нового курса для проверки редактора.');
    await form.getByRole('button', { name: 'Создать курс', exact: true }).click();
    await expect(page).toHaveURL(/\/courses\/release-demo-course\/edit$/);
    await expect(page.locator('app-lesson-list')).toBeVisible();
    await form.locator('app-input[formcontrolname="title"] input').fill('Обновлённый демокурс');
    await form.getByRole('button', { name: 'Сохранить изменения', exact: true }).click();
    await expect(page).toHaveURL(/\/courses\/release-demo-course$/);
    await page.goto('/account/courses');
    const card = page.locator('.catalog__card').filter({ hasText: 'Обновлённый демокурс' });
    await expect(card).toBeVisible();
    await page.reload();
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: 'Удалить', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Удалить', exact: true }).click();
    await expect(card).toHaveCount(0);
});

test('admin customizes the existing site and restores placeholders', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('banner').getByRole('button', { name: 'Войти', exact: true }).click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Администратор', exact: true })
        .click();
    await page.goto('/account/settings');
    const editor = page.locator('app-demo-site-content');
    await expect(editor).toBeVisible();
    await editor.locator('app-input[formcontrolname="brand"] input').fill('Demo Academy');
    await editor.locator('app-input[formcontrolname="title"] input').fill('Мой учебный курс');
    await editor.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await editor.getByRole('link', { name: 'Посмотреть сайт', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мой учебный курс');
    await expect(page.locator('app-landing-header app-logo')).toContainText('Demo Academy');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Мой учебный курс');
    await page.goto('/account/settings');
    await editor.getByRole('button', { name: 'Восстановить заглушки', exact: true }).click();
    await editor.getByRole('link', { name: 'Посмотреть сайт', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('вашего курса');
});

test('demo exposes the existing admin feature sections', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('banner').getByRole('button', { name: 'Войти', exact: true }).click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Администратор', exact: true })
        .click();
    await page.goto('/articles/create');
    const articles = page.locator('app-article-management-list');
    await expect(articles).toBeVisible();
    await expect(articles.locator('a[href$="/edit"]').first()).toBeVisible();
    await page.goto('/account/analytics');
    await expect(page.locator('app-analytics-page')).toBeVisible();
    await page.goto('/account/newsletter');
    await expect(page.locator('app-newsletter-admin-page')).toBeVisible();
    await page.goto('/account/support-inbox');
    await expect(page.getByText('Демонстрационное обращение', { exact: true })).toBeVisible();
    await page.goto('/account/support');
    await expect(page.locator('app-account-support-page')).toBeVisible();
});

test('guest loads a filled example and returns to the unchanged template', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('вашего курса');
    await page.getByRole('button', { name: 'Попробовать демо', exact: true }).click();
    await expect(page).toHaveURL(/\/courses\/demo-project-management$/);
    const lesson = page.locator('app-lesson-card:visible').getByRole('button', {
        name: /1\. Цель и границы проекта/,
    });
    await expect(lesson).toBeVisible();
    await lesson.click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Цель и границы проекта');
    await expect(page.getByText('Здесь будет ваш видеоурок', { exact: true })).toBeVisible();
    await page.reload();
    await expect(lesson).toBeVisible();
    await page
        .locator('app-demo-footer')
        .getByRole('button', { name: 'Вернуться к шаблону' })
        .click();
    await page.getByRole('dialog').getByRole('button', { name: 'Вернуться к шаблону' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('вашего курса');
});
