import { NgComponentOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    EnvironmentInjector,
    computed,
    inject,
    input,
} from '@angular/core';

import { ArticleBlock } from '@shared/api/contracts';

import { ARTICLE_BLOCK_REGISTRY } from './article-block-registry';

@Component({
    selector: 'app-article-block-renderer',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [NgComponentOutlet],
    styles: `
        :host {
            display: block;
            width: 100%;
            min-width: 0;
        }
    `,
    template: `
        @if (componentType(); as cmp) {
            <ng-container
                *ngComponentOutlet="cmp; inputs: { data: block().data }; injector: injector"
            />
        }
    `,
})
export class ArticleBlockRendererComponent {
    readonly block = input.required<ArticleBlock>();
    protected readonly injector = inject(EnvironmentInjector);
    readonly componentType = computed(() => ARTICLE_BLOCK_REGISTRY[this.block().type] ?? null);
}
