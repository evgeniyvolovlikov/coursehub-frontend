import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TranslocoPipe } from '@jsverse/transloco';

import { AuthStore } from '@entities/user';

import { getErrorMessage } from '@shared/api/api-error';
import { injectTranslate } from '@shared/i18n';
import { ButtonComponent } from '@shared/ui/button';
import { CardComponent } from '@shared/ui/card';
import { IconComponent } from '@shared/ui/icon';
import { ModalComponent } from '@shared/ui/modal';
import { ToastStore } from '@shared/ui/toast';

@Component({
    selector: 'app-delete-account',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CardComponent, ButtonComponent, IconComponent, ModalComponent, TranslocoPipe],
    templateUrl: './delete-account.component.html',
    styleUrl: './delete-account.component.scss',
})
export class DeleteAccountComponent {
    private readonly translate = injectTranslate();
    private readonly authStore = inject(AuthStore);
    private readonly toastStore = inject(ToastStore);
    private readonly destroyRef = inject(DestroyRef);

    // Флаг открытия модального окна
    protected isDeleting = signal<boolean>(false);
    // Флаг выполнения запроса: пока он идёт, повторное удаление невозможно,
    // даже если модалку закрыли (например, Escape)
    protected isProcessing = signal<boolean>(false);

    /**
     * Открывает модальное окно подтверждения
     */
    onDeleteAccount(): void {
        if (this.isProcessing()) return;
        this.isDeleting.set(true);
    }

    /**
     * Подтверждает удаление. При ошибке показывает её пользователю.
     */
    confirmDeletion(): void {
        if (this.isProcessing()) return;
        this.isProcessing.set(true);

        this.authStore
            .deleteAccount()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.isProcessing.set(false);
                    this.isDeleting.set(false);
                },
                error: (err: unknown) => {
                    this.isProcessing.set(false);
                    this.toastStore.error(
                        getErrorMessage(err, this.translate('account.delete.error')),
                    );
                },
            });
    }

    /**
     * Закрывает модальное окно. Флаг isProcessing не трогаем: запрос продолжает идти.
     */
    closeModal(): void {
        this.isDeleting.set(false);
    }
}
