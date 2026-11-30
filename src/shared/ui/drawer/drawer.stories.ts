import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { ButtonComponent } from '../button';
import type { DrawerCloseBtnPosition, DrawerSide } from './drawer.component';
import { DrawerComponent } from './drawer.component';

interface DrawerArgs {
    isOpen: boolean;
    side: DrawerSide;
    closeBtnPosition: DrawerCloseBtnPosition;
    showCloseBtn: boolean;
    ariaLabel: string | null;
}

/**
 * Выезжающая панель (справочник статей, меню на телефоне): фокус внутри панели,
 * Esc и клик по фону закрывают, Tab не выходит за пределы панели.
 */
const meta = {
    title: 'Shared/UI/Drawer',
    component: DrawerComponent,
    decorators: [moduleMetadata({ imports: [ButtonComponent] })],
    argTypes: {
        side: { control: 'inline-radio', options: ['left', 'right'] },
        closeBtnPosition: { control: 'inline-radio', options: ['left', 'right'] },
        ariaLabel: { control: 'text', description: 'null — «Панель» из словаря' },
    },
    args: {
        isOpen: false,
        side: 'right',
        closeBtnPosition: 'right',
        showCloseBtn: true,
        ariaLabel: 'Справочник статей',
    },
    parameters: {
        layout: 'fullscreen',
        // Панель — fixed поверх страницы: в Docs рендерим в отдельном iframe
        docs: { story: { inline: false, height: '480px' } },
    },
    render: (args) => ({
        props: args,
        template: `
            <div style="padding: 24px;">
                <button app-button color="primary" (click)="isOpen = true">Открыть панель</button>
            </div>
            <app-drawer
                [(isOpen)]="isOpen"
                [side]="side"
                [closeBtnPosition]="closeBtnPosition"
                [showCloseBtn]="showCloseBtn"
                [ariaLabel]="ariaLabel"
            >
                <h2 drawer-header style="margin: 0;">Статьи модуля 02</h2>
                <ul style="display: grid; gap: 12px; margin: 0; padding: 0; list-style: none;">
                    <li><a href="#">Гл-08 · linkedSignal</a></li>
                    <li><a href="#">Шп-03 · Шпаргалка по signals</a></li>
                    <li><a href="#">Зд-20 · Задача: debounce на сигналах</a></li>
                </ul>
            </app-drawer>
        `,
    }),
} satisfies Meta<DrawerArgs>;

export default meta;
type Story = StoryObj<DrawerArgs>;

export const Playground: Story = {};

export const Open: Story = {
    args: { isOpen: true },
};

export const CloseButtonLeft: Story = {
    args: { isOpen: true, closeBtnPosition: 'left' },
};

/** Выезжает слева — справочник, когда кнопку «A-Z» перетащили к левому краю */
export const LeftSide: Story = {
    args: { isOpen: true, side: 'left', closeBtnPosition: 'left' },
};

/** Открыть кнопкой → Esc закрывает панель (она становится inert) */
export const EscapeCloses: Story = {
    play: async ({ canvasElement }) => {
        await userEvent.click(
            within(canvasElement).getByRole('button', { name: 'Открыть панель' }),
        );

        const panel = await screen.findByRole('dialog');
        await waitFor(() => expect(panel).not.toHaveAttribute('inert'));

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(panel).toHaveAttribute('inert'));
    },
};
