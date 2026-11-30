import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import type { TabItem } from './tabs.component';
import { TabsComponent } from './tabs.component';

type Tab = 'lessons' | 'articles' | 'comments';

const ITEMS: readonly TabItem<Tab>[] = [
    { id: 'lessons', label: 'Уроки' },
    { id: 'articles', label: 'Статьи' },
    { id: 'comments', label: 'Комментарии' },
];

const ITEMS_WITH_HINT: readonly TabItem[] = [
    { id: 'basics', label: 'Основы', hint: 'модули 00–04' },
    { id: 'advanced', label: 'Продвинутое', hint: 'модули 05–09' },
    { id: 'practice', label: 'Практика', hint: 'модули 10–12' },
];

interface TabsArgs {
    value: Tab;
    ariaLabel: string;
}

/**
 * Табы по WAI-ARIA (автоматическая активация): ←/→ — соседняя вкладка, Home/End —
 * первая/последняя, в порядке Tab только активная. Панель рисует потребитель и
 * связывает через tabId()/panelId().
 */
const meta = {
    title: 'Shared/UI/Tabs',
    component: TabsComponent,
    argTypes: {
        value: { control: 'inline-radio', options: ITEMS.map((item) => item.id) },
    },
    args: {
        value: 'lessons',
        ariaLabel: 'Понравилось',
    },
    render: (args) => ({
        props: { ...args, items: ITEMS },
        template: `
            <div style="width: min(480px, 90vw);">
                <app-tabs #tabs [items]="items" [(value)]="value" [ariaLabel]="ariaLabel" />
                <div
                    role="tabpanel"
                    tabindex="0"
                    style="padding: 16px 0;"
                    [id]="tabs.panelId(value)"
                    [attr.aria-labelledby]="tabs.tabId(value)"
                >
                    Активная вкладка: <strong>{{ value }}</strong>
                </div>
            </div>
        `,
    }),
} satisfies Meta<TabsArgs>;

export default meta;
type Story = StoryObj<TabsArgs>;

export const Playground: Story = {};

/** С подписью второй строкой — как программа курса на лендинге */
export const WithHints: Story = {
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { items: ITEMS_WITH_HINT, value: 'basics' },
        template: `<app-tabs [items]="items" [(value)]="value" ariaLabel="Программа курса" />`,
    }),
};

/** Клавиатура: → переключает на следующую вкладку, End — на последнюю */
export const Keyboard: Story = {
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        // По имени, а не деструктуризацией массива: noUncheckedIndexedAccess дал бы HTMLElement | undefined
        const first = canvas.getByRole('tab', { name: 'Уроки' });
        const second = canvas.getByRole('tab', { name: 'Статьи' });
        const last = canvas.getByRole('tab', { name: 'Комментарии' });

        await userEvent.click(first);
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(second).toHaveAttribute('aria-selected', 'true'));
        await waitFor(() => expect(second).toHaveFocus());

        await userEvent.keyboard('{End}');
        await waitFor(() => expect(last).toHaveAttribute('aria-selected', 'true'));
    },
};
