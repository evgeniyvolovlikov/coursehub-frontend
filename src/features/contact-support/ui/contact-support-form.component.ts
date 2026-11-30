import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { SUPPORT_CATEGORY_LABEL_KEY, SupportApiService } from '@entities/support';

import { getErrorMessage } from '@shared/api/api-error';
import {
    SUPPORT_CATEGORIES,
    SUPPORT_LIMITS,
    type SupportCategory,
    type SupportTicket,
} from '@shared/api/contracts';
import { LanguageStore, injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { InputComponent } from '@shared/ui/input';
import { SelectComponent, type SelectOption } from '@shared/ui/select';
import { TextareaComponent } from '@shared/ui/textarea';
import { ToastStore } from '@shared/ui/toast';

/**
 * Форма обращения в поддержку. Обращение сохраняется на сервере и приходит админу
 * письмом; ответ — письмом пользователю и в списке «Мои обращения».
 */
@Component({
    selector: 'app-contact-support-form',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        ReactiveFormsModule,
        ButtonComponent,
        InputComponent,
        SelectComponent,
        TextareaComponent,
        TranslocoPipe,
    ],
    templateUrl: './contact-support-form.component.html',
    styleUrl: './contact-support-form.component.scss',
})
export class ContactSupportFormComponent {
    private readonly api = inject(SupportApiService);
    private readonly language = inject(LanguageStore);
    private readonly toast = inject(ToastStore);
    private readonly translate = injectTranslate();

    /** Достигнут лимит обращений без ответа — форма блокируется заранее, без запроса */
    readonly limitReached = input<boolean>(false);
    readonly created = output<SupportTicket>();

    protected readonly limits = SUPPORT_LIMITS;
    protected readonly sending = signal(false);

    protected readonly categoryOptions = computed<SelectOption[]>(() =>
        SUPPORT_CATEGORIES.map((value) => ({
            value,
            label: this.translate(SUPPORT_CATEGORY_LABEL_KEY[value]),
        })),
    );

    protected readonly form = new FormGroup({
        category: new FormControl<SupportCategory>('QUESTION', {
            nonNullable: true,
            validators: [Validators.required],
        }),
        subject: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.minLength(SUPPORT_LIMITS.SUBJECT_MIN_LENGTH),
                Validators.maxLength(SUPPORT_LIMITS.SUBJECT_MAX_LENGTH),
            ],
        }),
        body: new FormControl('', {
            nonNullable: true,
            validators: [
                Validators.required,
                Validators.minLength(SUPPORT_LIMITS.BODY_MIN_LENGTH),
                Validators.maxLength(SUPPORT_LIMITS.BODY_MAX_LENGTH),
            ],
        }),
    });

    protected submit(): void {
        if (this.sending() || this.limitReached()) return;
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }
        const { category, subject, body } = this.form.getRawValue();
        this.sending.set(true);
        this.api
            .create({
                category,
                subject: subject.trim(),
                body: body.trim(),
                locale: this.language.lang(),
            })
            .subscribe({
                next: (ticket) => {
                    this.sending.set(false);
                    this.form.reset();
                    this.toast.success(this.translate('support.form.sent'));
                    this.created.emit(ticket);
                },
                error: (err: unknown) => {
                    this.sending.set(false);
                    this.toast.error(getErrorMessage(err, this.translate('support.form.error')));
                },
            });
    }
}
