import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import type { SelectOption, SelectOptionGroup } from './select.component';
import { SelectComponent } from './select.component';

const OPTIONS: SelectOption[] = [
    { value: 'QUESTION', label: 'Вопрос по курсу' },
    { value: 'BUG', label: 'Ошибка на сайте' },
    { value: 'ACCOUNT', label: 'Аккаунт и вход' },
    { value: 'OTHER', label: 'Другое', disabled: false },
];

const GROUPS: SelectOptionGroup[] = [
    {
        label: 'Основы',
        options: [
            { value: 'components', label: 'Компоненты' },
            { value: 'templates', label: 'Шаблоны' },
        ],
    },
    {
        label: 'Реактивность',
        options: [
            { value: 'signals', label: 'Signals' },
            { value: 'rxjs', label: 'RxJS', disabled: true },
        ],
    },
];

interface SelectArgs {
    label: string;
    placeholder: string;
    errorMessage: string;
    required: boolean;
    disabled: boolean;
    initial: string | null;
}

/**
 * Нативный select со стилями приложения — ControlValueAccessor. Опции плоским списком
 * (options) или группами (groups → optgroup). placeholder — пустая опция для required.
 */
const meta = {
    title: 'Shared/UI/Select',
    component: SelectComponent,
    decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
    argTypes: {
        initial: { control: 'select', options: [null, ...OPTIONS.map((o) => o.value)] },
    },
    args: {
        label: 'Тема обращения',
        placeholder: '',
        errorMessage: '',
        required: false,
        disabled: false,
        initial: 'QUESTION',
    },
    render: ({ required, disabled, initial, ...args }) => ({
        props: {
            ...args,
            options: OPTIONS,
            control: new FormControl<string | null>(
                { value: initial, disabled },
                { validators: required ? [Validators.required] : [] },
            ),
        },
        template: `
            <div style="width: min(360px, 90vw); display: grid; gap: 8px;">
                <app-select
                    [formControl]="control"
                    [label]="label"
                    [placeholder]="placeholder"
                    [errorMessage]="errorMessage"
                    [options]="options"
                />
                <code>value: {{ control.value ?? 'null' }}</code>
            </div>
        `,
    }),
} satisfies Meta<SelectArgs>;

export default meta;
type Story = StoryObj<SelectArgs>;

export const Playground: Story = {};

/** Обязательный выбор: пустая опция-подсказка, ошибка после ухода фокуса */
export const Required: Story = {
    args: { required: true, initial: null, placeholder: 'Выберите тему' },
    play: async ({ canvasElement }) => {
        const select = within(canvasElement).getByRole('combobox');

        await userEvent.click(select);
        await userEvent.tab();
        await waitFor(() => expect(select).toHaveAttribute('aria-invalid', 'true'));
    },
};

/** Выбор опции меняет значение контрола */
export const ChangeValue: Story = {
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await userEvent.selectOptions(canvas.getByRole('combobox'), 'BUG');
        await waitFor(() => expect(canvas.getByText('value: BUG')).toBeInTheDocument());
    },
};

export const Disabled: Story = {
    args: { disabled: true },
};

/** Группы опций (optgroup) — как категории статей по секциям */
export const Groups: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: {
            groups: GROUPS,
            control: new FormControl<string | null>(null),
        },
        template: `
            <div style="width: min(360px, 90vw);">
                <app-select
                    [formControl]="control"
                    label="Категория"
                    placeholder="Выберите категорию"
                    [groups]="groups"
                />
            </div>
        `,
    }),
};
