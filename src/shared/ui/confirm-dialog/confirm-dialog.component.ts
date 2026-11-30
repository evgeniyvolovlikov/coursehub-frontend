import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { ConfirmService } from '../../services/confirm.service';
import { ButtonComponent } from '../button';
import { ModalComponent } from '../modal';

/**
 * Хост диалога подтверждения: монтируется один раз в корневом компоненте и показывает запрос
 * из ConfirmService. Закрытие любым способом (Escape, подложка, крестик) считается отказом.
 */
@Component({
    selector: 'app-confirm-dialog',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ModalComponent, ButtonComponent, TranslocoPipe],
    templateUrl: './confirm-dialog.component.html',
    styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
    private readonly confirmService = inject(ConfirmService);

    protected readonly request = this.confirmService.request;
    protected readonly isOpen = computed(() => this.request() !== null);

    protected onOpenChange(open: boolean): void {
        if (!open) {
            this.confirmService.answer(false);
        }
    }

    protected answer(result: boolean): void {
        this.confirmService.answer(result);
    }
}
