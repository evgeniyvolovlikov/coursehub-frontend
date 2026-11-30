import { SecurityContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';

import { beforeEach, describe, expect, it } from 'vitest';

import { HtmlSanitizer, type RichTextFormat } from './html-sanitizer';

/**
 * HtmlSanitizer — единственное место, где HTML помечается доверенным (bypassSecurityTrustHtml).
 * Всё, что прошло сюда, вставляется в [innerHTML] без второй проверки Angular,
 * поэтому каждый вектор XSS из allow-list проверяется явно.
 */
describe('HtmlSanitizer', () => {
    let service: HtmlSanitizer;

    /** Доверенное значение → строка, которую увидит DOM */
    const render = (content: string, format: RichTextFormat = 'HTML'): string => {
        const result = service.richText(content, format);
        return typeof result === 'string'
            ? result
            : (TestBed.inject(DomSanitizer).sanitize(SecurityContext.HTML, result) ?? '');
    };

    beforeEach(() => {
        service = TestBed.inject(HtmlSanitizer);
    });

    describe('markdown', () => {
        it('превращает разметку в HTML из allow-list', () => {
            const html = render('## Раздел\n\nТекст с **жирным** и `кодом`', 'MARKDOWN');

            expect(html).toContain('<h2>Раздел</h2>');
            expect(html).toContain('<strong>жирным</strong>');
            expect(html).toContain('<code>кодом</code>');
        });

        it('h1 не разрешён: тег убирается, текст остаётся', () => {
            const html = render('# Заголовок', 'MARKDOWN');

            expect(html).not.toContain('<h1');
            expect(html).toContain('Заголовок');
        });

        it('HTML внутри markdown тоже чистится', () => {
            const html = render('Текст <script>alert(1)</script>', 'MARKDOWN');

            expect(html).not.toContain('<script');
            expect(html).toContain('Текст');
        });
    });

    describe('защита от XSS', () => {
        it.each([
            ['script', '<p>ok</p><script>alert(1)</script>', '<script'],
            ['обработчик события', '<img src="/a.png" onerror="alert(1)">', 'onerror'],
            ['javascript: в ссылке', '<a href="javascript:alert(1)">x</a>', 'javascript:'],
            ['iframe', '<iframe src="https://evil.example"></iframe>', '<iframe'],
            ['inline-стиль', '<p style="position:fixed">x</p>', 'style='],
            ['data-атрибут', '<p data-x="1">x</p>', 'data-x'],
            ['svg с onload', '<svg onload="alert(1)"></svg>', 'onload'],
            ['форма', '<form action="https://evil.example"><input></form>', '<form'],
        ])('удаляет: %s', (_name, input, forbidden) => {
            expect(render(input)).not.toContain(forbidden);
        });

        it('безопасные ссылки и картинки остаются', () => {
            const html = render(
                '<a href="https://angular.dev" title="Документация">ссылка</a><img src="/img/a.png" alt="Схема">',
            );

            expect(html).toContain('href="https://angular.dev"');
            expect(html).toContain('title="Документация"');
            expect(html).toContain('alt="Схема"');
        });

        it('таблицы разрешены', () => {
            const html = render('<table><tbody><tr><td>1</td></tr></tbody></table>');

            expect(html).toContain('<table>');
            expect(html).toContain('<td>1</td>');
        });
    });

    it('пустой контент — пустая строка без обращения к санитайзеру', () => {
        expect(service.richText('', 'MARKDOWN')).toBe('');
    });

    it('svg(): иконка из сборки без активного содержимого', () => {
        const result = service.svg(
            '<svg viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0h24"/></svg>',
        );
        const html = TestBed.inject(DomSanitizer).sanitize(SecurityContext.HTML, result) ?? '';

        expect(html).not.toContain('<script');
    });
});
