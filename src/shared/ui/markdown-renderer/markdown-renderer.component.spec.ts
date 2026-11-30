import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, settle } from '../../../testing/ui';
import { MarkdownRendererComponent } from './markdown-renderer.component';

describe('MarkdownRendererComponent', () => {
    async function setup(markdown: string): Promise<ComponentFixture<MarkdownRendererComponent>> {
        const fixture = TestBed.createComponent(MarkdownRendererComponent);
        fixture.componentRef.setInput('rawMarkdown', markdown);
        await settle(fixture);
        return fixture;
    }

    it('Markdown → HTML', async () => {
        const fixture = await setup('### Задача\n\nРеализуйте `debounce`:\n\n1. вход\n2. выход');

        expect(host(fixture).querySelector('h3')?.textContent).toBe('Задача');
        expect(host(fixture).querySelector('code')?.textContent).toBe('debounce');
        expect(host(fixture).querySelectorAll('ol li')).toHaveLength(2);
    });

    it('вставленный HTML очищается: без script и обработчиков', async () => {
        const fixture = await setup(
            'Текст <script>alert(1)</script><img src="/a.png" onerror="alert(2)">',
        );

        expect(host(fixture).querySelector('script')).toBeNull();
        expect(host(fixture).querySelector('[onerror]')).toBeNull();
        expect(host(fixture).textContent).toContain('Текст');
    });

    it('смена входа перерисовывает содержимое', async () => {
        const fixture = await setup('**старое**');

        fixture.componentRef.setInput('rawMarkdown', '**новое**');
        await settle(fixture);

        expect(host(fixture).querySelector('strong')?.textContent).toBe('новое');
    });
});
