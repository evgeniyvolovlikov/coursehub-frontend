import { JsonPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { TagsInputComponent } from './tags-input.component';

interface TagsInputArgs {
    label: string;
    placeholder: string;
    errorMessage: string;
    required: boolean;
    disabled: boolean;
    initial: string[];
}

/**
 * Теги статьи: Enter или уход фокуса — добавить, × или Backspace на пустом поле —
 * удалить последний. ControlValueAccessor со значением string[].
 */
const meta = {
    title: 'Shared/UI/TagsInput',
    component: TagsInputComponent,
    decorators: [moduleMetadata({ imports: [ReactiveFormsModule, JsonPipe] })],
    args: {
        label: 'Теги',
        placeholder: 'Введите тег и нажмите Enter',
        errorMessage: '',
        required: false,
        disabled: false,
        initial: ['signals', 'angular'],
    },
    render: ({ required, disabled, initial, ...args }) => ({
        props: {
            ...args,
            control: new FormControl<string[]>(
                { value: [...initial], disabled },
                { nonNullable: true, validators: required ? [Validators.required] : [] },
            ),
        },
        template: `
            <div style="width: min(420px, 90vw); display: grid; gap: 8px;">
                <app-tags-input
                    [formControl]="control"
                    [label]="label"
                    [placeholder]="placeholder"
                    [errorMessage]="errorMessage"
                />
                <code>value: {{ control.value | json }}</code>
            </div>
        `,
    }),
} satisfies Meta<TagsInputArgs>;

export default meta;
type Story = StoryObj<TagsInputArgs>;

export const Playground: Story = {};

export const Empty: Story = {
    args: { initial: [] },
};

/** Обязательное поле без тегов: «Добавьте хотя бы один тег» после ухода фокуса */
export const Required: Story = {
    args: { initial: [], required: true },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('textbox'));
        await userEvent.tab();
        await waitFor(() =>
            expect(canvasElement.querySelector('.app-tags-input--error')).not.toBeNull(),
        );
    },
};

export const Disabled: Story = {
    args: { disabled: true },
};

/** Enter добавляет тег, Backspace на пустом поле удаляет последний */
export const AddAndRemove: Story = {
    args: { initial: [] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const field = canvas.getByRole('textbox');

        await userEvent.type(field, 'rxjs{Enter}');
        await waitFor(() => expect(canvas.getByText('rxjs')).toBeInTheDocument());

        await userEvent.keyboard('{Backspace}');
        await waitFor(() => expect(canvas.queryByText('rxjs')).not.toBeInTheDocument());
    },
};
