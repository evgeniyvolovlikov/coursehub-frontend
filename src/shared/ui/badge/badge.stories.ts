import type { Meta, StoryObj } from '@storybook/angular-vite';

import { BadgeComponent } from './badge.component';
import type { BadgeSize, BadgeVariant } from './badge.component';

const VARIANTS: readonly BadgeVariant[] = [
    'primary',
    'info',
    'success',
    'warning',
    'error',
    'outline',
];
const SIZES: readonly BadgeSize[] = ['sm', 'md', 'lg'];

interface BadgeArgs {
    label: string;
    variant: BadgeVariant;
    size: BadgeSize;
}

const meta = {
    title: 'Shared/UI/Badge',
    component: BadgeComponent,
    argTypes: {
        variant: { control: 'inline-radio', options: VARIANTS },
        size: { control: 'inline-radio', options: SIZES },
    },
    args: {
        label: 'THEORY',
        variant: 'primary',
        size: 'md',
    },
    // Содержимое — через <ng-content>, поэтому шаблон, а не только inputs
    render: (args) => ({
        props: args,
        template: `<app-badge [variant]="variant" [size]="size">{{ label }}</app-badge>`,
    }),
} satisfies Meta<BadgeArgs>;

export default meta;
// Args — явно: при `component` в meta StoryObj<typeof meta> типизирует args по классу
type Story = StoryObj<BadgeArgs>;

export const Playground: Story = {};

export const Variants: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { variants: VARIANTS, sizes: SIZES },
        template: `
            <div style="display: grid; gap: 12px;">
                @for (size of sizes; track size) {
                    <div style="display: flex; gap: 8px; align-items: center;">
                        @for (variant of variants; track variant) {
                            <app-badge [variant]="variant" [size]="size">{{ variant }}</app-badge>
                        }
                    </div>
                }
            </div>
        `,
    }),
};
