import { NgOptimizedImage } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    booleanAttribute,
    input,
    linkedSignal,
} from '@angular/core';

import { injectDemoMode } from '../../config/environment.config';
import { ContentPlaceholderComponent } from '../content-placeholder';

/**
 * БЫЛО: 'assets/logo.svg' — каталога assets нет (angular.json копирует public/ в корень),
 * fallback всегда давал 404. Путь совпадает с public/icons/logo.svg.
 */
const FALLBACK_IMAGE = '/icons/logo.svg';
const DEFAULT_SIZES = '(max-width: 768px) 100vw, 50vw';

@Component({
    selector: 'app-cover-image',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './cover-image.component.html',
    styleUrl: './cover-image.component.scss',
    imports: [NgOptimizedImage, ContentPlaceholderComponent],
})
export class CoverImageComponent {
    protected readonly demoMode = injectDemoMode();
    readonly src = input<string | null>(null);
    readonly alt = input.required<string>();
    readonly priority = input(false, { transform: booleanAttribute });
    readonly sizes = input(DEFAULT_SIZES);

    protected readonly fallbackImage = FALLBACK_IMAGE;

    /**
     * БЫЛО: effect + allowSignalWrites (deprecated с v19) для сброса при смене src.
     * linkedSignal — декларативный «сброс при смене источника» без effect.
     */
    readonly isLoading = linkedSignal({ source: this.src, computation: () => true });
    readonly hasError = linkedSignal({ source: this.src, computation: () => false });

    onLoad(): void {
        this.isLoading.set(false);
    }

    onError(): void {
        this.hasError.set(true);
        this.isLoading.set(false);
    }
}
