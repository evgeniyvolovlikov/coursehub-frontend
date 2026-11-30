import type { Meta, StoryObj } from '@storybook/angular-vite';

import { CardComponent } from './card.component';

interface CardArgs {
    title: string;
    text: string;
}

/** Карточка-контейнер: фон, рамка, скругление и отступы из токенов */
const meta = {
    title: 'Shared/UI/Card',
    component: CardComponent,
    args: {
        title: 'Прогресс по курсу',
        text: 'Просмотрено 28 уроков из 172. Следующий — «linkedSignal: производное состояние».',
    },
    render: (args) => ({
        props: args,
        template: `
            <div style="width: min(420px, 90vw);">
                <app-card>
                    <h3 style="margin: 0 0 8px;">{{ title }}</h3>
                    <p style="margin: 0;">{{ text }}</p>
                </app-card>
            </div>
        `,
    }),
} satisfies Meta<CardArgs>;

export default meta;
type Story = StoryObj<CardArgs>;

export const Playground: Story = {};
