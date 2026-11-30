import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';

import { ProgressBarComponent } from './progress-bar.component';

interface ProgressBarArgs {
    value: number;
    showValue: boolean;
    ariaLabel: string | null;
}

/**
 * Линейный прогресс (курс, выпуск рассылки): role="progressbar", значение
 * округляется и ограничивается 0–100.
 */
const meta = {
    title: 'Shared/UI/ProgressBar',
    component: ProgressBarComponent,
    argTypes: {
        value: { control: { type: 'range', min: -20, max: 120, step: 1 } },
        ariaLabel: { control: 'text', description: 'null — «Прогресс» из словаря' },
    },
    args: {
        value: 37,
        showValue: true,
        ariaLabel: 'Прогресс по курсу',
    },
    render: (args) => ({
        props: args,
        template: `
            <div style="width: min(420px, 90vw);">
                <app-progress-bar [value]="value" [showValue]="showValue" [ariaLabel]="ariaLabel" />
            </div>
        `,
    }),
} satisfies Meta<ProgressBarArgs>;

export default meta;
type Story = StoryObj<ProgressBarArgs>;

export const Playground: Story = {};

export const WithoutValue: Story = {
    args: { showValue: false },
};

/** 140 → 100: значение за пределами диапазона не ломает полосу */
export const Clamped: Story = {
    args: { value: 140 },
    play: async ({ canvasElement }) => {
        const bar = within(canvasElement).getByRole('progressbar');
        await expect(bar).toHaveAttribute('aria-valuenow', '100');
    },
};
