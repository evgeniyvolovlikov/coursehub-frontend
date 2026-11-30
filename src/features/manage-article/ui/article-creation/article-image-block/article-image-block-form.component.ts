import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { injectDemoMode } from '@shared/config/environment.config';
import { ContentPlaceholderComponent } from '@shared/ui/content-placeholder';
import { InputComponent } from '@shared/ui/input';

@Component({
    selector: 'app-image-block-form',
    standalone: true,
    imports: [ReactiveFormsModule, InputComponent, TranslocoPipe, ContentPlaceholderComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div
            class="image-block-form"
            [formGroup]="form()"
        >
            @if (demoMode) {
                <app-content-placeholder kind="image" />
            }
            <app-input
                formControlName="url"
                [readonly]="demoMode"
                [label]="'articleForm.block.image.url' | transloco"
            />

            <div class="form-row form-row--2-cols">
                <app-input
                    formControlName="alt"
                    [label]="'articleForm.block.image.alt' | transloco"
                />
                <app-input
                    formControlName="caption"
                    [label]="'articleForm.block.image.caption' | transloco"
                />
            </div>
        </div>
    `,
    styleUrl: './article-image-block-form.component.scss',
})
export class ArticleImageBlockFormComponent {
    protected readonly demoMode = injectDemoMode();
    readonly form = input.required<FormGroup>();
}
