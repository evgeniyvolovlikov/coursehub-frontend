import type { Meta, StoryObj } from '@storybook/angular-vite';

import { ScrollTopButtonComponent } from './scroll-top-button.component';

interface ScrollTopButtonArgs {
    label: string;
    threshold: number | null;
    focusTargetId: string | null;
}

/**
 * Кнопка «Наверх»: появляется после прокрутки больше threshold (null — высота окна),
 * прокручивает плавно (без анимации при prefers-reduced-motion) и переводит фокус
 * на focusTargetId — клавиатура не остаётся внизу страницы.
 * Прокрутите холст истории вниз, чтобы кнопка появилась.
 */
const meta = {
    title: 'Shared/UI/ScrollTopButton',
    component: ScrollTopButtonComponent,
    argTypes: {
        threshold: { control: 'number' },
        focusTargetId: { control: 'text' },
    },
    args: {
        label: 'Наверх',
        threshold: 200,
        focusTargetId: 'story-top',
    },
    parameters: {
        layout: 'fullscreen',
        // Кнопка слушает прокрутку окна — в Docs нужен свой iframe
        docs: { story: { inline: false, height: '420px' } },
    },
    render: (args) => ({
        props: { ...args, paragraphs: Array.from({ length: 30 }, (_, i) => i + 1) },
        template: `
            <main style="padding: 24px; max-width: 640px;">
                <h1 id="story-top" tabindex="-1" style="margin-top: 0;">Урок 28 · linkedSignal</h1>
                @for (n of paragraphs; track n) {
                    <p>Абзац {{ n }}. Прокрутите вниз — справа снизу появится кнопка «Наверх».</p>
                }
            </main>
            <app-scroll-top-button [label]="label" [threshold]="threshold" [focusTargetId]="focusTargetId" />
        `,
    }),
} satisfies Meta<ScrollTopButtonArgs>;

export default meta;
type Story = StoryObj<ScrollTopButtonArgs>;

export const Playground: Story = {};
