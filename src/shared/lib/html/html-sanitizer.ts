import { Injectable, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import DOMPurify from 'dompurify';
import { marked } from 'marked';

import { stripSvgActiveContent } from './svg-sanitize';

/** Тип конфига из последней (строковой) перегрузки sanitize */
type Config = NonNullable<Parameters<typeof DOMPurify.sanitize>[1]>;

/**
 * Единая политика санитизации пользовательского контента.
 *
 * Одна allow-list политика (зеркало html-sanitizer.util.ts бекенда — вторая линия
 * защиты) + единственная точка bypassSecurityTrustHtml в приложении, после DOMPurify.
 *
 * SSR: DOMPurify нужен настоящий DOM. Раньше его давал isomorphic-dompurify через jsdom,
 * но jsdom — CommonJS с __dirname и не работает в ESM-бандле сервера Angular
 * («__dirname is not defined in ES module scope»). Поэтому на сервере (DOMPurify.isSupported
 * === false) пользовательский HTML НЕ помечается доверенным: строка уходит в [innerHTML]
 * как есть, и её чистит встроенный санитайзер Angular. В браузере при гидратации
 * innerHTML пересчитывается уже через DOMPurify.
 *
 * SVG иконок чистится без DOMPurify — см. svg-sanitize.ts (не тянет marked в main-бандл).
 */
const RICH_TEXT_POLICY: Config = {
    ALLOWED_TAGS: [
        'p',
        'br',
        'strong',
        'em',
        'u',
        's',
        'code',
        'pre',
        'blockquote',
        'ul',
        'ol',
        'li',
        'h2',
        'h3',
        'h4',
        'a',
        'img',
        'figure',
        'figcaption',
        // ⚠ Аудит: table/hr стилизует .markdown-body, но в старом allow-list их не было — сверить с бекендом
        'table',
        'thead',
        'tbody',
        'tr',
        'th',
        'td',
        'hr',
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class'],
    ALLOW_DATA_ATTR: false,
    // javascript:/data: в href/src отсекаются стандартным ALLOWED_URI_REGEXP DOMPurify
};

export type RichTextFormat = 'HTML' | 'MARKDOWN';

const EMPTY_HTML = '';

@Injectable({ providedIn: 'root' })
export class HtmlSanitizer {
    private readonly sanitizer = inject(DomSanitizer);

    /** Markdown/HTML → безопасный HTML. Сломанный markdown не роняет страницу */
    richText(content: string, format: RichTextFormat): SafeHtml | string {
        if (!content) return EMPTY_HTML;

        let html: string;
        try {
            html = format === 'MARKDOWN' ? marked.parse(content, { async: false }) : content;
        } catch {
            return EMPTY_HTML;
        }

        // Сервер: без доверия — [innerHTML] очистит встроенный санитайзер Angular
        if (!DOMPurify.isSupported) return html;

        return this.trust(DOMPurify.sanitize(html, RICH_TEXT_POLICY));
    }

    /** SVG из файлов сборки (иконки). IconService использует svg-sanitize.ts напрямую */
    svg(raw: string): SafeHtml {
        return this.trust(stripSvgActiveContent(raw));
    }

    private trust(clean: string): SafeHtml {
        // Единственный bypass в кодовой базе — строго после очистки
        return this.sanitizer.bypassSecurityTrustHtml(clean);
    }
}
