import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { AccordionComponent } from './accordion.component';

interface AccordionArgs {
    title: string;
    content: string;
    isOpen: boolean;
}

/**
 * Раскрывающийся блок: заголовок — слот [accordion-title], содержимое — ng-content.
 * Высота анимируется через --accordion-content-height (ResizeObserver).
 */
const meta = {
    title: 'Shared/UI/Accordion',
    component: AccordionComponent,
    args: {
        title: 'Модуль 02 · Signals',
        content:
            'signal, computed, effect, linkedSignal и resource: реактивность без zone.js. ' +
            'Уроки 21–34, статьи Гл-08 и Зд-20.',
        isOpen: false,
    },
    render: (args) => ({
        props: args,
        template: `
            <div style="width: min(480px, 90vw);">
                <app-accordion [(isOpen)]="isOpen">
                    <span accordion-title>{{ title }}</span>
                    <p style="margin: 0; padding: 12px 0;">{{ content }}</p>
                </app-accordion>
            </div>
        `,
    }),
} satisfies Meta<AccordionArgs>;

export default meta;
type Story = StoryObj<AccordionArgs>;

export const Playground: Story = {};

export const Open: Story = {
    args: { isOpen: true },
};

/** Клик по заголовку раскрывает блок: aria-expanded меняется на true */
export const Toggle: Story = {
    play: async ({ canvasElement }) => {
        const summary = within(canvasElement).getByRole('button');

        await expect(summary).toHaveAttribute('aria-expanded', 'false');
        await userEvent.click(summary);
        await waitFor(() => expect(summary).toHaveAttribute('aria-expanded', 'true'));
    },
};

/** Несколько аккордеонов подряд — как программа курса */
export const List: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: {
            modules: [
                { title: 'Модуль 00 · Введение', text: 'Окружение, CLI, структура проекта.' },
                {
                    title: 'Модуль 01 · Компоненты',
                    text: 'Шаблоны, inputs, outputs, control flow.',
                },
                { title: 'Модуль 02 · Signals', text: 'signal, computed, effect, linkedSignal.' },
            ],
        },
        template: `
            <div style="display: grid; gap: 8px; width: min(480px, 90vw);">
                @for (module of modules; track module.title) {
                    <app-accordion>
                        <span accordion-title>{{ module.title }}</span>
                        <p style="margin: 0; padding: 12px 0;">{{ module.text }}</p>
                    </app-accordion>
                }
            </div>
        `,
    }),
};
