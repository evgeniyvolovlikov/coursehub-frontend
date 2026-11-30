import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { CheckboxComponent } from './checkbox.component';

interface CheckboxArgs {
    label: string;
    checked: boolean;
    disabled: boolean;
}

/** Чекбокс: model checked или ControlValueAccessor в реактивной форме */
const meta = {
    title: 'Shared/UI/Checkbox',
    component: CheckboxComponent,
    decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
    args: {
        label: 'Согласен получать письма о новых модулях',
        checked: false,
        disabled: false,
    },
    render: (args) => ({
        props: args,
        template: `<app-checkbox [(checked)]="checked" [disabled]="disabled">{{ label }}</app-checkbox>`,
    }),
} satisfies Meta<CheckboxArgs>;

export default meta;
type Story = StoryObj<CheckboxArgs>;

export const Playground: Story = {};

export const Checked: Story = {
    args: { checked: true },
};

export const Disabled: Story = {
    args: { disabled: true, checked: true },
};

/** Клик по подписи переключает чекбокс (label обёртывает input) */
export const ClickLabel: Story = {
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const checkbox = canvas.getByRole('checkbox');

        await expect(checkbox).not.toBeChecked();
        await userEvent.click(canvas.getByText(args.label));
        await waitFor(() => expect(checkbox).toBeChecked());
    },
};

/** В реактивной форме: значение контрола выводится под чекбоксом */
export const InForm: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { control: new FormControl(true, { nonNullable: true }) },
        template: `
            <div style="display: grid; gap: 8px;">
                <app-checkbox [formControl]="control">Показывать субтитры</app-checkbox>
                <code>value: {{ control.value }}</code>
            </div>
        `,
    }),
};
