import type { Meta, StoryObj } from '@storybook/angular-vite';

import { MarkdownRendererComponent } from './markdown-renderer.component';

interface MarkdownRendererArgs {
    rawMarkdown: string;
}

/**
 * Только Markdown → безопасный HTML. Для новых мест используйте RichText:
 * он умеет и Markdown, и HTML, через тот же HtmlSanitizer.
 */
const meta = {
    title: 'Shared/UI/MarkdownRenderer',
    component: MarkdownRendererComponent,
    args: {
        rawMarkdown:
            '### Задача Зд-20\n\nРеализуйте `debounce` на сигналах:\n\n1. вход — `signal<string>`\n2. выход — значение через 300 мс тишины',
    },
    parameters: { layout: 'padded' },
    render: (args) => ({
        props: args,
        template: `
            <div style="max-width: 720px;">
                <app-markdown-renderer [rawMarkdown]="rawMarkdown" />
            </div>
        `,
    }),
} satisfies Meta<MarkdownRendererArgs>;

export default meta;
type Story = StoryObj<MarkdownRendererArgs>;

export const Playground: Story = {};
