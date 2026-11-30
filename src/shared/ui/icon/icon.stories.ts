import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';

import { IconComponent } from './icon.component';
import type { IconSize } from './icon.component';
import { ICON_NAMES, type IconName } from './icon.types';

const SIZES: readonly IconSize[] = ['s', 'm', 'l', 'xl', 'xxl'];

interface IconArgs {
    name: IconName;
    size: IconSize;
    description: string;
}

/**
 * SVG грузится IconService через HttpClient из /icons — работает благодаря
 * staticDirs: ['../public'] в main.ts и provideHttpClient в preview.ts.
 */
const meta = {
    title: 'Shared/UI/Icon',
    component: IconComponent,
    argTypes: {
        name: { control: 'select', options: ICON_NAMES },
        size: { control: 'inline-radio', options: SIZES },
        description: {
            description:
                'Пусто — декоративная иконка (aria-hidden); задано — role="img" с подписью',
        },
    },
    args: {
        name: 'book-open',
        size: 'l',
        description: '',
    },
    render: (args) => ({
        props: args,
        template: `<app-icon [name]="name" [size]="size" [description]="description" />`,
    }),
} satisfies Meta<IconArgs>;

export default meta;
// Args — явно: при `component` в meta StoryObj<typeof meta> типизирует args по классу
type Story = StoryObj<IconArgs>;

export const Playground: Story = {};

/**
 * Галерея всех иконок. play-проверка: каждое имя из ICON_NAMES действительно
 * загрузилось из public/icons — опечатка в имени или забытый файл видны сразу.
 */
export const Gallery: Story = {
    parameters: { controls: { disable: true }, layout: 'padded' },
    render: () => ({
        props: { names: ICON_NAMES },
        template: `
            <ul style="display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 16px; padding: 0; list-style: none;">
                @for (name of names; track name) {
                    <li style="display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 12px;">
                        <app-icon [name]="name" size="l" />
                        <code>{{ name }}</code>
                    </li>
                }
            </ul>
        `,
    }),
    play: async ({ canvasElement }) => {
        await waitFor(
            () =>
                expect(canvasElement.querySelectorAll('app-icon svg')).toHaveLength(
                    ICON_NAMES.length,
                ),
            { timeout: 5000 },
        );
    },
};
