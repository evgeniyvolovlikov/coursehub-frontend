import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { InputComponent } from '@shared/ui/input';
import { TextareaComponent } from '@shared/ui/textarea';

@Component({
    selector: 'app-code-block-form',
    standalone: true,
    imports: [ReactiveFormsModule, InputComponent, TextareaComponent, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div [formGroup]="form()">
            <div class="form-row form-row--2-cols">
                <app-input
                    formControlName="language"
                    [label]="'articleForm.block.code.language' | transloco"
                />
                <app-input
                    formControlName="filename"
                    [label]="'articleForm.block.code.filename' | transloco"
                />
            </div>

            <app-textarea
                formControlName="code"
                [label]="'articleForm.block.code.code' | transloco"
                [rows]="12"
            ></app-textarea>
        </div>
    `,
    styleUrl: './article-code-block-form.component.scss',
})
export class ArticleCodeBlockFormComponent {
    readonly form = input.required<FormGroup>();
}
