import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, query, settle } from '../../../testing/ui';
import type { RichTextFormat } from '../../lib/html/html-sanitizer';
import { RichTextComponent } from './rich-text.component';

describe('RichTextComponent', () => {
    async function setup(
        content: string,
        format?: RichTextFormat,
    ): Promise<ComponentFixture<RichTextComponent>> {
        const fixture = TestBed.createComponent(RichTextComponent);
        fixture.componentRef.setInput('content', content);
        if (format) fixture.componentRef.setInput('format', format);
        await settle(fixture);
        return fixture;
    }

    const body = (fixture: ComponentFixture<RichTextComponent>): HTMLElement =>
        query(host(fixture), '.markdown-body');

    it('по умолчанию — Markdown', async () => {
        const fixture = await setup('## linkedSignal\n\n- `signal`\n- `computed`');

        expect(body(fixture).querySelector('h2')?.textContent).toBe('linkedSignal');
        expect(body(fixture).querySelectorAll('li code')).toHaveLength(2);
    });

    it('HTML выводится как есть, если теги разрешены', async () => {
        const fixture = await setup('<p>Абзац с <strong>жирным</strong></p>', 'HTML');

        expect(body(fixture).querySelector('p strong')?.textContent).toBe('жирным');
    });

    it('XSS вырезается: script, обработчики, javascript:-ссылки', async () => {
        const fixture = await setup(
            '<p>Текст</p><script>alert(1)</script>' +
                '<img src="/a.png" onerror="alert(2)" alt="">' +
                '<a href="javascript:alert(3)">ссылка</a>',
            'HTML',
        );

        expect(body(fixture).querySelector('script')).toBeNull();
        expect(body(fixture).querySelector('[onerror]')).toBeNull();
        expect(body(fixture).querySelector('a')?.getAttribute('href') ?? '').not.toContain(
            'javascript:',
        );
        expect(body(fixture).textContent).toContain('Текст');
    });

    it('теги вне allow-list вырезаются, текст остаётся', async () => {
        const fixture = await setup(
            '<iframe src="https://evil.example"></iframe><div>внутри</div>',
            'HTML',
        );

        expect(body(fixture).querySelector('iframe')).toBeNull();
        expect(body(fixture).querySelector('div')).toBeNull();
        expect(body(fixture).textContent).toContain('внутри');
    });

    it('пустой контент — пустой блок', async () => {
        const fixture = await setup('');

        expect(body(fixture).innerHTML).toBe('');
    });
});
