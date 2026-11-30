import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';

import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import { type ConfirmOptions, ConfirmService } from '../../services/confirm.service';
import { ButtonComponent } from '../button';
import { ConfirmDialogComponent } from './confirm-dialog.component';

/**
 * Хост для истории: в приложении диалог монтируется один раз в AppComponent,
 * а вызывается через ConfirmService.confirm() — здесь то же самое.
 */
@Component({
    selector: 'app-confirm-dialog-story-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ConfirmDialogComponent, ButtonComponent],
    template: `
        <div style="display: grid; gap: 12px; justify-items: center;">
            <button
                app-button
                color="primary"
                (click)="ask()"
            >
                Открыть диалог
            </button>
            <code>Ответ: {{ answer() ?? '—' }}</code>
        </div>
        <app-confirm-dialog />
    `,
})
class ConfirmDialogStoryHostComponent {
    private readonly confirmService = inject(ConfirmService);

    readonly options = input.required<ConfirmOptions>();
    protected readonly answer = signal<string | null>(null);

    protected async ask(): Promise<void> {
        const result = await this.confirmService.confirm(this.options());
        this.answer.set(result ? 'подтвердил' : 'отменил');
    }
}

interface ConfirmDialogArgs {
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel: string;
    tone: 'default' | 'danger';
}

const meta = {
    title: 'Shared/UI/ConfirmDialog',
    component: ConfirmDialogComponent,
    decorators: [moduleMetadata({ imports: [ConfirmDialogStoryHostComponent] })],
    argTypes: {
        tone: { control: 'inline-radio', options: ['default', 'danger'] },
        confirmLabel: { description: 'Пусто — «Подтвердить» из словаря' },
        cancelLabel: { description: 'Пусто — «Отмена» из словаря' },
    },
    args: {
        title: 'Закрыть обращение?',
        message: '«Не воспроизводится видео урока 28» уйдёт в закрытые, ответить будет нельзя.',
        confirmLabel: '',
        cancelLabel: '',
        tone: 'default',
    },
    parameters: {
        // Модалка — fixed на весь экран: в Docs рендерим в отдельном iframe
        docs: { story: { inline: false, height: '420px' } },
    },
    render: (args) => ({
        props: {
            options: {
                title: args.title,
                message: args.message,
                confirmLabel: args.confirmLabel || undefined,
                cancelLabel: args.cancelLabel || undefined,
                tone: args.tone,
            } satisfies ConfirmOptions,
        },
        template: `<app-confirm-dialog-story-host [options]="options" />`,
    }),
} satisfies Meta<ConfirmDialogArgs>;

export default meta;
type Story = StoryObj<ConfirmDialogArgs>;

export const Playground: Story = {};

/** Опасное действие: кнопка подтверждения красная */
export const Danger: Story = {
    args: {
        title: 'Удалить аккаунт?',
        message:
            'Прогресс, сертификаты и комментарии будут удалены без возможности восстановления.',
        confirmLabel: 'Да, удалить',
        tone: 'danger',
    },
};

/** Открыть → «Отмена» → ответ «отменил», диалог закрыт */
export const CancelFlow: Story = {
    args: { cancelLabel: 'Не закрывать' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Открыть диалог' }));

        const dialog = await screen.findByRole('dialog');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Не закрывать' }));

        await waitFor(() => expect(canvas.getByText(/отменил/)).toBeInTheDocument());
        await expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    },
};
