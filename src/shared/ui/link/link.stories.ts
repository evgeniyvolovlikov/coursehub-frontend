import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';

import type { LinkTarget, LinkVariant } from './link.component';
import { LinkComponent } from './link.component';

const VARIANTS: readonly LinkVariant[] = ['primary', 'secondary', 'underline'];

interface LinkArgs {
    label: string;
    variant: LinkVariant;
    target: LinkTarget;
    rel: string | null;
    isActive: boolean;
}

/**
 * Ссылка (атрибутный компонент a[app-link]). target="_blank" без явного rel получает
 * rel="noopener noreferrer" автоматически.
 */
const meta = {
    title: 'Shared/UI/Link',
    component: LinkComponent,
    argTypes: {
        variant: { control: 'inline-radio', options: VARIANTS },
        target: { control: 'inline-radio', options: ['_self', '_blank', '_parent', '_top'] },
        rel: { control: 'text' },
    },
    args: {
        label: 'Смотреть в уроке 28',
        variant: 'primary',
        target: '_self',
        rel: null,
        isActive: false,
    },
    render: (args) => ({
        props: args,
        template: `
            <a app-link href="#" [variant]="variant" [target]="target" [rel]="rel" [isActive]="isActive">{{ label }}</a>
        `,
    }),
} satisfies Meta<LinkArgs>;

export default meta;
type Story = StoryObj<LinkArgs>;

export const Playground: Story = {};

export const Variants: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { variants: VARIANTS },
        template: `
            <div style="display: flex; gap: 24px;">
                @for (variant of variants; track variant) {
                    <a app-link href="#" [variant]="variant">{{ variant }}</a>
                }
                <a app-link href="#" isActive>active</a>
            </div>
        `,
    }),
};

/** Внешняя ссылка: rel="noopener noreferrer" ставится сам */
export const External: Story = {
    args: { label: 'Документация Angular', target: '_blank' },
    play: async ({ canvasElement }) => {
        const link = within(canvasElement).getByRole('link');

        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    },
};
