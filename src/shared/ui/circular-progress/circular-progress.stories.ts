import type { Meta, StoryObj } from '@storybook/angular-vite';

import { CircularProgressComponent } from './circular-progress.component';

interface CircularProgressArgs {
    value: number;
    size: number;
    strokeWidth: number;
    showLabel: boolean;
}

/** Кольцевой прогресс (обзор профиля): значение ограничивается 0–100 */
const meta = {
    title: 'Shared/UI/CircularProgress',
    component: CircularProgressComponent,
    argTypes: {
        value: { control: { type: 'range', min: 0, max: 100, step: 1 } },
        size: { control: { type: 'range', min: 48, max: 320, step: 4 } },
        strokeWidth: { control: { type: 'range', min: 2, max: 32, step: 1 } },
    },
    args: {
        value: 42,
        size: 180,
        strokeWidth: 12,
        showLabel: true,
    },
    render: (args) => ({
        props: args,
        template: `
            <app-circular-progress [value]="value" [size]="size" [strokeWidth]="strokeWidth" [showLabel]="showLabel" />
        `,
    }),
} satisfies Meta<CircularProgressArgs>;

export default meta;
type Story = StoryObj<CircularProgressArgs>;

export const Playground: Story = {};

export const Empty: Story = { args: { value: 0 } };

export const Complete: Story = { args: { value: 100 } };

/** Значение вне диапазона ограничивается: 140 → 100 */
export const Clamped: Story = { args: { value: 140 } };

export const Small: Story = { args: { size: 64, strokeWidth: 6, showLabel: false } };
