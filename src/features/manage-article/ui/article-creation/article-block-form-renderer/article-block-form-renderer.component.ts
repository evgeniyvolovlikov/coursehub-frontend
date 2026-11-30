import { NgComponentOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    EnvironmentInjector,
    computed,
    inject,
    input,
} from '@angular/core';
import { FormGroup } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { ArticleBlockType } from '@shared/api/contracts';

import { ARTICLE_BLOCK_FORM_REGISTRY } from '../article-form.registry';

@Component({
    selector: 'app-article-block-form-renderer',
    standalone: true,
    imports: [NgComponentOutlet, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    styles: `
        :host {
            display: block;
            width: 100%;
        }

        .error-text {
            font-size: var(--font-size-sm);
            color: var(--status-error);
        }
    `,
    template: `
        @if (componentType(); as cmp) {
            <ng-container
                *ngComponentOutlet="cmp; inputs: { form: dataFormGroup() }; injector: injector"
            />
        } @else {
            <div class="error-text">{{ 'articleForm.blocks.unknown' | transloco }}</div>
        }
    `,
})
export class ArticleBlockFormRendererComponent {
    readonly type = input.required<ArticleBlockType>();
    readonly dataFormGroup = input.required<FormGroup>();
    protected readonly injector = inject(EnvironmentInjector);
    readonly componentType = computed(() => ARTICLE_BLOCK_FORM_REGISTRY[this.type()] ?? null);
}
