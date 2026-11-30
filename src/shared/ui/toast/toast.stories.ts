import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { ButtonComponent } from '../button';
import { ToastComponent } from './toast.component';
import { ToastStore } from './toast.store';
import type { ToastType } from './toast.types';

const TYPES: readonly ToastType[] = ['success', 'info', 'warning', 'error'];

/**
 * Хост для истории: в приложении <app-toast /> один на всё приложение,
 * а уведомления показываются через ToastStore — здесь то же самое.
 */
@Component({
    selector: 'app-toast-story-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ToastComponent, ButtonComponent],
    template: `
        <div style="display: flex; flex-wrap: wrap; gap: 8px; padding: 24px;">
            @for (type of types; track type) {
                <button
                    app-button
                    variant="outline"
                    (click)="show(type)"
                >
                    {{ type }}
                </button>
            }
            <button
                app-button
                variant="clear"
                (click)="store.clear()"
            >
                Очистить
            </button>
        </div>
        <app-toast />
    `,
})
class ToastStoryHostComponent {
    protected readonly store = inject(ToastStore);
    protected readonly types = TYPES;

    readonly message = input('Обращение отправлено. Ответ придёт на почту');
    /** 0 — уведомление не исчезает само */
    readonly duration = input(5000);

    protected show(type: ToastType): void {
        this.store.show(this.message(), type, this.duration());
    }
}

interface ToastArgs {
    message: string;
    duration: number;
}

/**
 * Уведомления: ошибка — role="alert" (объявляется сразу), остальные — role="status".
 * Исчезают через duration мс с анимацией; × закрывает сразу.
 */
const meta = {
    title: 'Shared/UI/Toast',
    component: ToastComponent,
    decorators: [moduleMetadata({ imports: [ToastStoryHostComponent] })],
    argTypes: {
        duration: { control: 'number', description: '0 — не исчезает само' },
    },
    args: {
        message: 'Обращение отправлено. Ответ придёт на почту',
        duration: 5000,
    },
    parameters: {
        layout: 'fullscreen',
        docs: { story: { inline: false, height: '360px' } },
    },
    render: (args) => ({
        props: args,
        template: `<app-toast-story-host [message]="message" [duration]="duration" />`,
    }),
} satisfies Meta<ToastArgs>;

export default meta;
type Story = StoryObj<ToastArgs>;

export const Playground: Story = {};

/** Ошибка: role="alert", не исчезает, пока не закрыть крестиком */
export const ErrorStaysUntilClosed: Story = {
    args: { message: 'Не удалось отправить обращение', duration: 0 },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'error' }));

        const alert = await screen.findByRole('alert');
        await expect(alert).toHaveTextContent('Не удалось отправить обращение');

        await userEvent.click(within(alert).getByRole('button'));
        await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    },
};
