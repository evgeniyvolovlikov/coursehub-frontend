import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { InputComponent } from './input.component';

type InputType = 'text' | 'password' | 'email' | 'number';

interface InputArgs {
    type: InputType;
    label: string;
    placeholder: string;
    errorMessage: string;
    readonly: boolean;
    disabled: boolean;
    required: boolean;
}

/**
 * Текстовое поле — ControlValueAccessor. Ошибки валидации показываются после touched,
 * текст — из словаря на языке интерфейса (validation.*); errorMessage перекрывает его.
 * В историях контрол создаётся заново при смене args — так видно required и disabled.
 */
const meta = {
    title: 'Shared/UI/Input',
    component: InputComponent,
    decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
    argTypes: {
        type: { control: 'inline-radio', options: ['text', 'password', 'email', 'number'] },
        errorMessage: { description: 'Внешняя ошибка (например, с сервера)' },
    },
    args: {
        type: 'text',
        label: 'Имя пользователя',
        placeholder: 'ivan_petrov',
        errorMessage: '',
        readonly: false,
        disabled: false,
        required: false,
    },
    render: ({ required, disabled, ...args }) => ({
        props: {
            ...args,
            control: new FormControl(
                { value: '', disabled },
                { nonNullable: true, validators: required ? [Validators.required] : [] },
            ),
        },
        template: `
            <div style="width: min(360px, 90vw);">
                <app-input
                    [formControl]="control"
                    [type]="type"
                    [label]="label"
                    [placeholder]="placeholder"
                    [errorMessage]="errorMessage"
                    [readonly]="readonly"
                />
            </div>
        `,
    }),
} satisfies Meta<InputArgs>;

export default meta;
type Story = StoryObj<InputArgs>;

export const Playground: Story = {};

/** Обязательное поле: звёздочка у подписи, ошибка после ухода фокуса */
export const Required: Story = {
    args: { required: true },
    play: async ({ canvasElement }) => {
        const input = within(canvasElement).getByRole('textbox');

        await userEvent.click(input);
        await userEvent.tab();
        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'));
    },
};

/** Ошибка, пришедшая снаружи (например, «имя занято» с сервера) */
export const ExternalError: Story = {
    args: { errorMessage: 'Это имя уже занято' },
};

/** Пароль: кнопка показать/скрыть с aria-pressed */
export const Password: Story = {
    args: { type: 'password', label: 'Пароль', placeholder: '' },
};

export const Disabled: Story = {
    args: { disabled: true },
};

export const Readonly: Story = {
    args: { readonly: true, placeholder: 'Только чтение' },
};
