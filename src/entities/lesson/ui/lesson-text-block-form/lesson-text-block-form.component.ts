import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { SelectComponent } from '@shared/ui/select';
import { TextareaComponent } from '@shared/ui/textarea';

import { TEXT_FORMAT_OPTIONS } from '../../model/lesson-text-format.constants';

@Component({
    selector: 'app-lesson-text-block-form',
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
                [label]="'lessonAdmin.block.format' | transloco"
                [options]="textFormatOptions"
            />

            <app-textarea
                formControlName="content"
                [label]="'lessonAdmin.block.content' | transloco"
                [rows]="6"
            ></app-textarea>
        </div>
    `,
    styles: [
        `
            :host {
                display: block;
                width: 100%;
            }
            .text-block-form {
                display: flex;
                flex-direction: column;
                gap: var(--unit-3);
            }
        `,
    ],
})
export class LessonTextBlockFormComponent {
    readonly form = input.required<FormGroup>();
    protected readonly textFormatOptions = TEXT_FORMAT_OPTIONS;
}
