import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { InputComponent } from '@shared/ui/input';
import { TextareaComponent } from '@shared/ui/textarea';

@Component({
    selector: 'app-complexity-block-form',
    standalone: true,
    imports: [ReactiveFormsModule, InputComponent, TextareaComponent, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div [formGroup]="form()">
            <div class="form-row form-row--2-cols">
                <app-input
                    formControlName="time"
                    [label]="'articleForm.block.complexity.time' | transloco"
                />
                <app-input
                    formControlName="space"
                    [label]="'articleForm.block.complexity.space' | transloco"
                />
            </div>

            <app-textarea
                formControlName="description"
                [label]="'articleForm.block.complexity.description' | transloco"
                [rows]="2"
            ></app-textarea>
        </div>
    `,
    styleUrl: './article-complexity-block-form.component.scss',
})
export class ArticleComplexityBlockFormComponent {
    readonly form = input.required<FormGroup>();
}
