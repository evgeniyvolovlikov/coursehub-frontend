import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';

import type { RichTextFormat } from '../../lib/html/html-sanitizer';
import { RichTextComponent } from './rich-text.component';

const MARKDOWN = `## linkedSignal

Производный сигнал, который **можно перезаписать** вручную, — пока не изменится источник.

- \`signal\` — состояние
- \`computed\` — только чтение
- \`linkedSignal\` — производное и записываемое

\`\`\`ts
const page = linkedSignal({ source: this.filter, computation: () => 1 });
\`\`\`

> Статья **Гл-08**, урок 28 · модуль 02 · Signals.

[Документация Angular](https://angular.dev)`;

const HTML = `<h2>Шпаргалка</h2>
<p>Абзац с <strong>жирным</strong>, <em>курсивом</em> и <code>кодом</code>.</p>
<ol><li>Первый пункт</li><li>Второй пункт</li></ol>`;

interface RichTextArgs {
    content: string;
    format: RichTextFormat;
}

/**
 * Текст статьи или урока: Markdown или HTML → безопасный HTML (HtmlSanitizer).
 * Скрипты и обработчики событий вырезаются — см. историю Sanitized.
 */
const meta = {
    title: 'Shared/UI/RichText',
    component: RichTextComponent,
    argTypes: {
        format: { control: 'inline-radio', options: ['MARKDOWN', 'HTML'] },
        content: { control: 'text' },
    },
    args: {
        content: MARKDOWN,
        format: 'MARKDOWN',
    },
    parameters: { layout: 'padded' },
    render: (args) => ({
        props: args,
        template: `
            <div style="max-width: 720px;">
                <app-rich-text [content]="content" [format]="format" />
            </div>
        `,
    }),
} satisfies Meta<RichTextArgs>;

export default meta;
type Story = StoryObj<RichTextArgs>;

export const Markdown: Story = {};

export const Html: Story = {
    args: { content: HTML, format: 'HTML' },
};

/** XSS не проходит: script и onerror вырезаются санитайзером */
export const Sanitized: Story = {
    args: {
        format: 'HTML',
        content:
            // img без src: проверяется вырезание onerror, а браузер не идёт за картинкой (без 404)
            '<p>Безопасный текст</p><script>alert(1)</script><img onerror="alert(2)" alt="">',
    },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByText('Безопасный текст')).toBeInTheDocument();
        await expect(canvasElement.querySelector('script')).toBeNull();
        await expect(canvasElement.querySelector('[onerror]')).toBeNull();
    },
};
