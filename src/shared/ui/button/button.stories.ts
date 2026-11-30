import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, within } from 'storybook/test';

import { ButtonComponent } from './button.component';
import type { ButtonColor, ButtonSize, ButtonVariant } from './button.component';

const VARIANTS: readonly ButtonVariant[] = ['filled', 'outline', 'clear', 'fab'];
const COLORS: readonly ButtonColor[] = ['default', 'primary', 'error', 'success'];
const SIZES: readonly ButtonSize[] = ['s', 'm', 'l', 'xl'];

/**
 * Аргументы описаны явно: компонент — атрибутный (`button[app-button]`), поэтому
 * истории рендерятся шаблоном, а label и clicked — не inputs компонента.
 */
interface ButtonArgs {
    label: string;
    variant: ButtonVariant;
    color: ButtonColor;
    size: ButtonSize;
    disabled: boolean;
    loading: boolean;
    fullWidth: boolean;
    clicked: (event: MouseEvent) => void;
}

const meta = {
    title: 'Shared/UI/Button',
    component: ButtonComponent,
    argTypes: {
        variant: { control: 'inline-radio', options: VARIANTS },
        color: { control: 'inline-radio', options: COLORS },
        size: { control: 'inline-radio', options: SIZES },
        clicked: { table: { disable: true } },
    },
    args: {
        label: 'Начать обучение',
        variant: 'filled',
        color: 'primary',
        size: 'm',
        disabled: false,
        loading: false,
        fullWidth: false,
        // fn(): вызовы видны во вкладке Actions и проверяются в play-функциях
        clicked: fn(),
    },
    render: (args) => ({
        props: args,
        template: `
            <button
                app-button
                [variant]="variant"
                [color]="color"
                [size]="size"
                [disabled]="disabled"
                [loading]="loading"
                [fullWidth]="fullWidth"
                (click)="clicked($event)"
            >
                {{ label }}
            </button>
        `,
    }),
} satisfies Meta<ButtonArgs>;

export default meta;
/**
 * StoryObj<ButtonArgs>, а не StoryObj<typeof meta>: при `component` в meta Storybook
 * выводит args из свойств класса (InputSignal), и `args: { loading: true }` не проходил
 * проверку типов — из-за этого args в историях ниже были закомментированы.
 */
type Story = StoryObj<ButtonArgs>;

/** Песочница: все параметры меняются во вкладке Controls */
export const Playground: Story = {};

/** Матрица «вариант × цвет» — быстро увидеть, что сломалось после правки токенов */
export const Variants: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { variants: VARIANTS, colors: COLORS },
        template: `
            <div style="display: grid; grid-template-columns: repeat(4, auto); gap: 12px; align-items: center;">
                @for (variant of variants; track variant) {
                    @for (color of colors; track color) {
                        <button app-button [variant]="variant" [color]="color">{{ variant }} / {{ color }}</button>
                    }
                }
            </div>
        `,
    }),
};

export const Sizes: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { sizes: SIZES },
        template: `
            <div style="display: flex; gap: 12px; align-items: center;">
                @for (size of sizes; track size) {
                    <button app-button color="primary" [size]="size">Размер {{ size }}</button>
                }
            </div>
        `,
    }),
};

export const Loading: Story = {
    args: { loading: true, label: 'Сохраняем…' },
};

/** Заблокированная кнопка: атрибут disabled и никаких кликов */
export const Disabled: Story = {
    args: { disabled: true },
    play: async ({ args, canvasElement }) => {
        const button = within(canvasElement).getByRole('button');

        await expect(button).toBeDisabled();
        button.click();
        await expect(args.clicked).not.toHaveBeenCalled();
    },
};

/** Ссылка в виде кнопки: навигация остаётся ссылкой (новая вкладка, href) */
export const AsLink: Story = {
    render: (args) => ({
        props: args,
        template: `
            <a app-button href="#" [variant]="variant" [color]="color" [size]="size" [disabled]="disabled">
                {{ label }}
            </a>
        `,
    }),
};

/** Заблокированная ссылка: aria-disabled, вне порядка табуляции, клик гасится */
export const DisabledLink: Story = {
    ...AsLink,
    args: { disabled: true },
    play: async ({ canvasElement }) => {
        const link = within(canvasElement).getByRole('link');

        await expect(link).toHaveAttribute('aria-disabled', 'true');
        await expect(link).toHaveAttribute('tabindex', '-1');
    },
};
