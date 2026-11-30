import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';

import { LogoComponent } from './logo.component';

/** Логотип — ссылка на главную с переведённой aria-подписью «На главную» */
const meta = {
    title: 'Shared/UI/Logo',
    component: LogoComponent,
} satisfies Meta<LogoComponent>;

export default meta;
type Story = StoryObj<LogoComponent>;

export const Default: Story = {
    play: async ({ canvasElement }) => {
        const link = within(canvasElement).getByRole('link');

        // routerLink пишет в href абсолютный адрес (http://localhost:6006/) — сравниваем путь
        const href = link.getAttribute('href') ?? '';
        await expect(new URL(href, window.location.origin).pathname).toBe('/');
        await expect(link).toHaveAttribute('aria-label');
    },
};
