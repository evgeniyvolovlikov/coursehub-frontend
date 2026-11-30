import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { SelectComponent, SelectOption } from '@shared/ui/select';
import { TextareaComponent } from '@shared/ui/textarea';

const TEXT_FORMAT_OPTIONS: SelectOption[] = [
    { value: 'MARKDOWN', label: 'Markdown' },
    { value: 'HTML', label: 'HTML' },
];

@Component({
    selector: 'app-text-block-form',
    standalone: true,
    imports: [ReactiveFormsModule, SelectComponent, TextareaComponent, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div
            class="text-block-form"
            [formGroup]="form()"
        >
            <app-select
                formControlName="format"
                [label]="'articleForm.block.text.format' | transloco"
                [options]="textFormatOptions"
            />

            <app-textarea
                formControlName="content"
                [label]="'articleForm.block.text.content' | transloco"
                [rows]="12"
            ></app-textarea>
        </div>
    `,
})
export class ArticleTextBlockFormComponent {
    readonly form = input.required<FormGroup>();
    protected readonly textFormatOptions = TEXT_FORMAT_OPTIONS;
}
