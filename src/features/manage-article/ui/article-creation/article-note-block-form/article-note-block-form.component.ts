import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { injectTranslate, translateLabels } from '@shared/i18n';
import { SelectComponent, SelectOption } from '@shared/ui/select';
import { TextareaComponent } from '@shared/ui/textarea';

/** label — ключ словаря */
const NOTE_TYPE_OPTIONS: readonly SelectOption[] = [
    { value: 'INFO', label: 'articleForm.block.note.INFO' },
    { value: 'WARNING', label: 'articleForm.block.note.WARNING' },
    { value: 'ERROR', label: 'articleForm.block.note.ERROR' },
];

@Component({
    selector: 'app-note-block-form',
    standalone: true,
    imports: [ReactiveFormsModule, SelectComponent, TextareaComponent, TranslocoPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div
            class="note-block-form"
            [formGroup]="form()"
        >
            <app-select
                formControlName="noteType"
                [label]="'articleForm.block.note.type' | transloco"
                [options]="noteTypeOptions()"
            />

            <app-textarea
                formControlName="text"
                [label]="'articleForm.block.note.text' | transloco"
                [rows]="3"
            ></app-textarea>
        </div>
    `,
    styles: `
        .note-block-form {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
    `,
})
export class ArticleNoteBlockFormComponent {
    private readonly translate = injectTranslate();
    readonly form = input.required<FormGroup>();

    protected readonly noteTypeOptions = computed(() =>
        translateLabels(NOTE_TYPE_OPTIONS, this.translate),
    );
}
