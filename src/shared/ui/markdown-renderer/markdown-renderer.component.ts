import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { HtmlSanitizer } from '../../lib/html/html-sanitizer';

/**
 * Устаревший компонент: новый код использует <app-rich-text>. Оставлен для обратной
 * совместимости и делегирует единой политике HtmlSanitizer (та же allow-list, что на
 * бекенде, и тот же серверный фолбэк для SSR) — без собственного DOMPurify.
 */
@Component({
    selector: 'app-markdown-renderer',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './markdown-renderer.component.html',
    styleUrl: './markdown-renderer.component.scss',
})
export class MarkdownRendererComponent {
    private readonly sanitizer = inject(HtmlSanitizer);

    readonly rawMarkdown = input.required<string>();

    readonly parsedContent = computed(() =>
        this.sanitizer.richText(this.rawMarkdown(), 'MARKDOWN'),
    );
}
