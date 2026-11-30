import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { ButtonComponent } from '../button';
import { IconComponent } from '../icon';
import { DropdownComponent } from './dropdown.component';

interface DropdownArgs {
    align: 'start' | 'end';
    triggerOnHover: boolean;
    mobileSheet: boolean;
    ariaLabel: string | null;
}

/**
 * Выпадающее меню: триггер — слот [dropdownTrigger], панель — [dropdownContent].
 * Открытие по клику, Enter/Space (или по наведению), закрытие по Esc и клику снаружи.
 * Пункты — role="menuitem" (menuitemradio — фокус сначала на отмеченный).
 */
const meta = {
    title: 'Shared/UI/Dropdown',
    component: DropdownComponent,
    decorators: [moduleMetadata({ imports: [ButtonComponent, IconComponent] })],
    argTypes: {
        align: { control: 'inline-radio', options: ['start', 'end'] },
        ariaLabel: { control: 'text', description: 'null — «Меню» из словаря' },
    },
    args: {
        align: 'end',
        triggerOnHover: false,
        mobileSheet: false,
        ariaLabel: 'Меню аккаунта',
    },
    parameters: {
        // Место под раскрытую панель
        docs: { story: { height: '280px' } },
    },
    render: (args) => ({
        props: args,
        template: `
            <div style="padding: 16px 16px 200px; display: flex; justify-content: center;">
                <app-dropdown
                    [align]="align"
                    [triggerOnHover]="triggerOnHover"
                    [mobileSheet]="mobileSheet"
                    [ariaLabel]="ariaLabel"
                >
                    <span dropdownTrigger style="display: inline-flex; gap: 6px; align-items: center; padding: 8px 12px;">
                        Аккаунт <app-icon name="chevron-down" size="s" />
                    </span>
                    <div dropdownContent role="none" style="display: grid; gap: 4px; min-width: 200px;">
                        <button app-button role="menuitem" variant="clear" fullWidth>Профиль</button>
                        <button app-button role="menuitem" variant="clear" fullWidth>Настройки</button>
                        <button app-button role="menuitem" variant="clear" color="error" fullWidth>Выйти</button>
                    </div>
                </app-dropdown>
            </div>
        `,
    }),
} satisfies Meta<DropdownArgs>;

export default meta;
type Story = StoryObj<DropdownArgs>;

export const Playground: Story = {};

export const AlignStart: Story = {
    args: { align: 'start' },
};

export const OpenOnHover: Story = {
    args: { triggerOnHover: true },
};

/** Клик по триггеру → меню с тремя пунктами → Esc закрывает */
export const KeyboardFlow: Story = {
    play: async ({ canvasElement }) => {
        const trigger = within(canvasElement).getByRole('button', { name: /Аккаунт/ });

        await userEvent.click(trigger);
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
        const menu = await screen.findByRole('menu');
        await expect(within(menu).getAllByRole('menuitem')).toHaveLength(3);

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    },
};
