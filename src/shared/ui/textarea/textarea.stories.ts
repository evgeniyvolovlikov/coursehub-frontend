import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { TextareaComponent } from './textarea.component';

interface TextareaArgs {
    label: string;
    placeholder: string;
    rows: number;
    monospace: boolean;
    errorMessage: string;
    maxLength: number;
    disabled: boolean;
}

/**
 * Многострочное поле — ControlValueAccessor. monospace — для кода в редакторе статей.
 * maxLength в историях — валидатор Validators.maxLength: ошибка «Максимальная длина — N».
 */
const meta = {
    title: 'Shared/UI/Textarea',
    component: TextareaComponent,
    decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
    argTypes: {
        rows: { control: { type: 'range', min: 2, max: 16, step: 1 } },
        maxLength: { control: 'number' },
    },
    args: {
        label: 'Сообщение',
        placeholder: 'Расскажите подробнее…',
        rows: 5,
        monospace: false,
        errorMessage: '',
        maxLength: 4000,
        disabled: false,
    },
    render: ({ maxLength, disabled, ...args }) => ({
        props: {
            ...args,
            control: new FormControl(
                { value: '', disabled },
                { nonNullable: true, validators: [Validators.maxLength(maxLength)] },
            ),
        },
        template: `
            <div style="width: min(480px, 90vw);">
                <app-textarea
                    [formControl]="control"
                    [label]="label"
                    [placeholder]="placeholder"
                    [rows]="rows"
                    [monospace]="monospace"
                    [errorMessage]="errorMessage"
                />
            </div>
        `,
    }),
} satisfies Meta<TextareaArgs>;

export default meta;
type Story = StoryObj<TextareaArgs>;

export const Playground: Story = {};

/** Код в редакторе статьи */
export const Monospace: Story = {
    args: { label: 'Код', placeholder: 'const count = signal(0);', monospace: true },
};

/** Превышена длина: ошибка из словаря на языке интерфейса */
export const TooLong: Story = {
    args: { maxLength: 10 },
    play: async ({ canvasElement }) => {
        const field = within(canvasElement).getByRole('textbox');

        await userEvent.type(field, 'Слишком длинный текст');
        await userEvent.tab();
        await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'));
    },
};

export const Disabled: Story = {
    args: { disabled: true },
};
