import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { FormArray, FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { ButtonComponent } from '@shared/ui/button';
import { InputComponent } from '@shared/ui/input';
import { TextareaComponent } from '@shared/ui/textarea';

import { createFeatureItemForm } from '../../../model/article-blocks-form.factory';
import { FeatureItemForm } from '../../../model/manage-article.types';

@Component({
    selector: 'app-features-block-form',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    styleUrl: './article-features-block-form.component.scss',
    imports: [
        ReactiveFormsModule,
        InputComponent,
        TextareaComponent,
        ButtonComponent,
        TranslocoPipe,
    ],
    template: `
        <div [formGroup]="form()">
            <app-input
                formControlName="sectionTitle"
                [label]="'articleForm.block.features.sectionTitle' | transloco"
                [placeholder]="'articleForm.block.features.sectionPlaceholder' | transloco"
            />

            <div class="features-list">
                <div class="features-list__title">
                    {{ 'articleForm.block.features.items' | transloco }}
                </div>

                <div formArrayName="items">
                    @for (item of items.controls; track $index; let i = $index) {
                        <div
                            class="feature-item-card"
                            [formGroupName]="i"
                        >
                            <app-input
                                formControlName="title"
                                [label]="'articleForm.block.features.itemTitle' | transloco"
                            />
                            <app-textarea
                                formControlName="description"
                                [label]="'articleForm.block.features.itemText' | transloco"
                                [rows]="2"
                            />
                            <button
                                app-button
                                type="button"
                                variant="clear"
                                size="m"
                                (click)="removeItem(i)"
                            >
                                {{ 'articleForm.block.features.remove' | transloco }}
                            </button>
                        </div>
                    }
                </div>

                <button
                    app-button
                    type="button"
                    variant="outline"
                    size="m"
                    (click)="addItem()"
                >
                    {{ 'articleForm.block.features.add' | transloco }}
                </button>
            </div>
        </div>
    `,
})
export class ArticleFeaturesBlockFormComponent {
    readonly form = input.required<FormGroup>();
    private readonly fb = inject(NonNullableFormBuilder);

    get items(): FormArray<FormGroup<FeatureItemForm>> {
        return this.form().get('items') as FormArray<FormGroup<FeatureItemForm>>;
    }

    addItem(): void {
        this.items.push(createFeatureItemForm(this.fb));
    }

    removeItem(index: number): void {
        if (this.items.length <= 1) return;
        this.items.removeAt(index);
    }
}
