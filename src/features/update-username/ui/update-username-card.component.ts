import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
    AbstractControl,
    NonNullableFormBuilder,
    ReactiveFormsModule,
    ValidationErrors,
    Validators,
} from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { UserStore } from '@entities/user';

import { getErrorMessage } from '@shared/api/api-error';
import { RESERVED_USERNAMES, USERNAME_PATTERN } from '@shared/api/contracts';
import { injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { CardComponent } from '@shared/ui/card';
import { IconComponent } from '@shared/ui/icon';
import { InputComponent } from '@shared/ui/input';
import { ToastStore } from '@shared/ui/toast';

const FALLBACK_ERROR_KEY = 'account.username.error';

/** Ввод нормализуется так же, как перед отправкой: регистр бекенду не важен для пользователя */
const normalizeUsername = (value: string): string => value.trim().toLowerCase();

/**
 * Зеркало update-profile.dto.ts: @Matches(USERNAME_PATTERN) + @IsNotIn(RESERVED_USERNAMES).
 * Проверяется нормализованное значение — иначе «Ivan» отклонялся бы формой, хотя уйдёт «ivan».
 */
const usernameValidator = (control: AbstractControl<string>): ValidationErrors | null => {
    const value = normalizeUsername(control.value);
    if (!value) return null; // пустоту ловит Validators.required
    if (!USERNAME_PATTERN.test(value)) return { pattern: true };
    if (RESERVED_USERNAMES.includes(value)) return { reserved: true };
    return null;
};

/**
 * Ключи словаря для ошибок app-input: передаются переопределениями resolveErrorText
 * (shared/utils/lib/control-errors.ts) по ключам валидатора pattern / reserved.
 */
export const USERNAME_ERROR_MESSAGES = {
    pattern: 'account.username.pattern',
    reserved: 'validation.reserved',
} as const;

/** Шаблон без изменений: userStore стал protected (раньше private + чтение в шаблоне) */
@Component({
    selector: 'app-update-username-card',
    standalone: true,
    imports: [
        ReactiveFormsModule,
        ButtonComponent,
        CardComponent,
        IconComponent,
        InputComponent,
        TranslocoPipe,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './update-username-card.component.html',
    styleUrl: './update-username-card.component.scss',
})
export class UpdateUsernameCardComponent {
    private readonly translate = injectTranslate();
    private readonly fb = inject(NonNullableFormBuilder);
    protected readonly userStore = inject(UserStore);
    private readonly destroyRef = inject(DestroyRef);
    private readonly toastStore = inject(ToastStore);

    protected readonly isEditing = signal(false);
    /** Сетевое состояние — из стора, без локального дубля isSaving */
    protected readonly isSaving = this.userStore.isSaving;
    protected readonly errorMessage = signal<string | null>(null);

    protected readonly form = this.fb.group({
        // БЫЛО: minLength(2) — бекенд требует ^[a-z0-9_]{3,30}$, «Ab» или «вася» давали 400
        username: ['', [Validators.required, usernameValidator]],
    });

    protected onEdit(): void {
        this.resetForm();
        this.isEditing.set(true);
    }

    protected onCancel(): void {
        this.isEditing.set(false);
        this.errorMessage.set(null);
        this.resetForm();
    }

    protected onSave(): void {
        if (this.form.invalid || this.isSaving()) return;

        const username = normalizeUsername(this.form.controls.username.value);

        // БЫЛО: неизменённое имя молча игнорировалось — пользователь застревал в режиме редактирования
        if (username === this.userStore.username()) {
            this.onCancel();
            return;
        }

        this.errorMessage.set(null);

        this.userStore
            .updateProfile({ username })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.toastStore.success(this.translate('account.username.updated'));
                    this.isEditing.set(false);
                },
                error: (err: unknown) => {
                    // БЫЛО: err?.message — у ApiError это может быть string[] (ValidationPipe)
                    const message = getErrorMessage(err, this.translate(FALLBACK_ERROR_KEY));
                    this.toastStore.error(message);
                    this.errorMessage.set(message);
                },
            });
    }

    private resetForm(): void {
        this.form.reset({ username: this.userStore.username() ?? '' });
    }
}
