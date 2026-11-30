import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

import { TranslocoService } from '@jsverse/transloco';

import { ConfirmService } from '@shared/services/confirm.service';
import { UnsavedChangesAware } from '@shared/utils/lib/unsaved-changes';

/**
 * Спрашивает подтверждение, если со страницы уходят при несохранённых изменениях.
 * Страница должна реализовать UnsavedChangesAware.
 */
export const unsavedChangesGuard: CanDeactivateFn<UnsavedChangesAware> = (component) => {
    if (!component.hasUnsavedChanges()) {
        return true;
    }

    const transloco = inject(TranslocoService);
    return inject(ConfirmService).confirm({
        title: transloco.translate('guards.unsaved.title'),
        message: transloco.translate('guards.unsaved.message'),
        confirmLabel: transloco.translate('guards.unsaved.confirm'),
        cancelLabel: transloco.translate('guards.unsaved.cancel'),
        tone: 'danger',
    });
};
