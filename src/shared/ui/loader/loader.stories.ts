import type { Meta, StoryObj } from '@storybook/angular-vite';

import { LoaderComponent } from './loader.component';

interface LoaderArgs {
    isGlobal: boolean;
    label: string;
}

/**
 * Спиннер с role="status". isGlobal — на весь экран (fixed), иначе — поверх родителя
 * с position: relative (в историях — рамка 320×200).
 */
const meta = {
    title: 'Shared/UI/Loader',
    component: LoaderComponent,
    args: {
        isGlobal: false,
        label: 'Загрузка курса…',
    },
    parameters: {
        docs: { story: { inline: false, height: '320px' } },
    },
    render: (args) => ({
        props: args,
        template: `
            <div style="position: relative; width: 320px; height: 200px; border: 1px dashed var(--border-light);">
                <app-loader [isGlobal]="isGlobal" [label]="label" />
            </div>
        `,
    }),
} satisfies Meta<LoaderArgs>;

export default meta;
type Story = StoryObj<LoaderArgs>;

export const Playground: Story = {};

export const WithoutLabel: Story = {
    args: { label: '' },
};

/** На весь экран — как при переходе между ленивыми страницами */
export const Global: Story = {
    args: { isGlobal: true },
    parameters: { layout: 'fullscreen' },
};
