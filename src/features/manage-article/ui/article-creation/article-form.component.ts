/* eslint-disable @angular-eslint/no-output-native */
import { UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { FormArray, FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { ArticleBlockType, NavigationSection } from '@shared/api/contracts';
import { DEMO_IMAGE_URL } from '@shared/config/demo-feature.config';
import { injectDemoMode } from '@shared/config/environment.config';
import { injectTranslate, translateLabels } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { ContentPlaceholderComponent } from '@shared/ui/content-placeholder';
import { InputComponent } from '@shared/ui/input';
import { SelectComponent } from '@shared/ui/select';
import { TagsInputComponent } from '@shared/ui/tags-input';
import { TextareaComponent } from '@shared/ui/textarea';

import { createBlockGroup } from '../../model/article-blocks-form.factory';
import { ARTICLE_CODE_ERRORS, ArticleCodeErrorKey } from '../../model/article-code.form';
import {
    ARTICLE_PRIORITY_OPTIONS,
    AVAILABLE_BLOCKS,
    LEVEL_OPTIONS,
    STATUS_OPTIONS,
    articleKindOptions,
} from '../../model/article-form.constants';
import { ArticleLessonPreview } from '../../model/article-lessons.preview';
import { ArticleFormModel, BlockFormGroup } from '../../model/manage-article.types';
import { ArticleBlockFormRendererComponent } from './article-block-form-renderer/article-block-form-renderer.component';

@Component({
    selector: 'app-article-form',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './article-form.component.html',
    styleUrl: './article-form.component.scss',
    imports: [
        ReactiveFormsModule,
        ButtonComponent,
        ContentPlaceholderComponent,
        InputComponent,
        UpperCasePipe,
        TextareaComponent,
        SelectComponent,
        TagsInputComponent,
        ArticleBlockFormRendererComponent,
        TranslocoPipe,
    ],
})
export class ArticleFormComponent {
    protected readonly demoMode = injectDemoMode();
    private readonly translate = injectTranslate();
    readonly form = input.required<FormGroup<ArticleFormModel>>();
    readonly isEditMode = input<boolean>(false);
    readonly isSubmitting = input<boolean>(false);
    readonly navigationTree = input<NavigationSection[]>([]);
    /** Уроки статьи по введённым номерам — с названием и модулем из скелета курса */
    readonly lessonsPreview = input<ArticleLessonPreview[]>([]);
    /** Скелет курса ещё грузится: номера уроков пока не проверить */
    readonly isCourseLoading = input<boolean>(false);

    readonly save = output<void>();
    readonly cancel = output<void>();

    private readonly fb = inject(NonNullableFormBuilder);

    protected readonly categoryGroups = computed(() =>
        this.navigationTree().map((section) => ({
            label: section.title,
            options: section.items.map((category) => ({
                value: category.id,
                label: category.title,
            })),
        })),
    );

    protected readonly kindOptions = computed(() => articleKindOptions(this.translate));
    protected readonly priorityOptions = computed(() =>
        translateLabels(ARTICLE_PRIORITY_OPTIONS, this.translate),
    );

    protected readonly missingLessons = computed(() =>
        this.lessonsPreview()
            .filter((item) => item.lessonId === null)
            .map((item) => item.number),
    );

    /** Тексты ошибок группы «Код статьи» (валидатор группы, а не отдельных полей) */
    protected codeErrors(): string[] {
        const errors = this.form().controls.code.errors ?? {};
        return (Object.keys(errors) as ArticleCodeErrorKey[])
            .filter((key) => key in ARTICLE_CODE_ERRORS)
            .map((key) => {
                const error: { key: string; params?: Record<string, number> } =
                    ARTICLE_CODE_ERRORS[key];
                return this.translate(error.key, error.params);
            });
    }

    protected readonly statusOptions = computed(() =>
        translateLabels(STATUS_OPTIONS, this.translate),
    );
    protected readonly levelOptions = LEVEL_OPTIONS;
    protected readonly availableBlocks = computed(() =>
        translateLabels(AVAILABLE_BLOCKS, this.translate),
    );

    get blocksFormArray(): FormArray<FormGroup<BlockFormGroup>> {
        return this.form().controls.blocks;
    }

    protected addBlock(type: ArticleBlockType): void {
        const data = this.demoMode && type === 'IMAGE' ? { url: DEMO_IMAGE_URL } : undefined;
        this.blocksFormArray.push(createBlockGroup(this.fb, type, data));
    }

    protected removeBlock(index: number): void {
        this.blocksFormArray.removeAt(index);
    }

    protected onSubmit(): void {
        if (this.form().invalid) {
            this.form().markAllAsTouched();
            return;
        }
        this.save.emit();
    }

    protected onCancel(): void {
        this.cancel.emit();
    }
}
