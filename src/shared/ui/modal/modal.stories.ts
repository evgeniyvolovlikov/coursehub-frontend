import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { ButtonComponent } from '../button';
import type { ModalSize } from './modal.component';
import { ModalComponent } from './modal.component';

const SIZES: readonly ModalSize[] = ['xs', 's', 'm', 'l', 'xl'];

interface ModalArgs {
    isOpen: boolean;
    size: ModalSize;
    ariaLabel: string | null;
    closeOnBackdropClick: boolean;
}

/**
 * Модальное окно: блокирует прокрутку страницы, держит фокус внутри (Tab по кругу),
 * закрывается крестиком, Esc и (если разрешено) кликом по фону. Вложенные модалки —
 * через общий стек оверлеев: Esc закрывает только верхнюю.
 */
const meta = {
    title: 'Shared/UI/Modal',
    component: ModalComponent,
    decorators: [moduleMetadata({ imports: [ButtonComponent] })],
    argTypes: {
        size: { control: 'inline-radio', options: SIZES },
        ariaLabel: { control: 'text', description: 'null — «Диалог» из словаря' },
    },
    args: {
        isOpen: false,
        size: 'm',
        ariaLabel: 'Отзыв о курсе',
        closeOnBackdropClick: true,
    },
    parameters: {
        layout: 'fullscreen',
        docs: { story: { inline: false, height: '480px' } },
    },
    render: (args) => ({
        props: args,
        template: `
            <div style="padding: 24px;">
                <button app-button color="primary" (click)="isOpen = true">Открыть модалку</button>
            </div>
            <app-modal
                [(isOpen)]="isOpen"
                [size]="size"
                [ariaLabel]="ariaLabel"
                [closeOnBackdropClick]="closeOnBackdropClick"
            >
                <h2 style="margin: 0 0 12px;">Оцените курс</h2>
                <p style="margin: 0 0 16px;">
                    Отзыв появится на странице курса. Изменить или удалить его можно в любой момент.
                </p>
                <div style="display: flex; gap: 8px; justify-content: flex-end;">
                    <button app-button variant="outline" (click)="isOpen = false">Позже</button>
                    <button app-button color="primary">Оставить отзыв</button>
                </div>
            </app-modal>
        `,
    }),
} satisfies Meta<ModalArgs>;

export default meta;
type Story = StoryObj<ModalArgs>;

export const Playground: Story = {};

export const Open: Story = {
    args: { isOpen: true },
};

/** Самый узкий размер — диалоги подтверждения */
export const ExtraSmall: Story = {
    args: { isOpen: true, size: 'xs' },
};

/** Клик по фону не закрывает — для форм, где жалко потерять ввод */
export const StickyBackdrop: Story = {
    args: { isOpen: true, closeOnBackdropClick: false },
};

/** Открыть → фокус внутри диалога → Esc закрывает */
export const EscapeCloses: Story = {
    play: async ({ canvasElement }) => {
        await userEvent.click(
            within(canvasElement).getByRole('button', { name: 'Открыть модалку' }),
        );

        const dialog = await screen.findByRole('dialog');
        await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    },
};
