import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject } from '@angular/core';

/**
 * Контракт для компонентов страниц, у которых могут быть несохранённые изменения.
 * Его проверяет маршрутный гвард `unsavedChangesGuard` перед уходом со страницы.
 */
export interface UnsavedChangesAware {
    hasUnsavedChanges(): boolean;
}

/**
 * Системное предупреждение браузера при закрытии вкладки или перезагрузке, пока есть
 * несохранённые изменения. Текст такого окна задаёт браузер, свой показать нельзя.
 * Вызывать только в контексте внедрения; слушатель снимается при уничтожении компонента.
 */
export function warnBeforeUnload(hasChanges: () => boolean): void {
    const view = inject(DOCUMENT).defaultView;
    if (!view) {
        return;
    }

    const listener = (event: BeforeUnloadEvent): void => {
        if (hasChanges()) {
            event.preventDefault();
            event.returnValue = ''; // нужно старым браузерам, чтобы показать окно
        }
    };

    view.addEventListener('beforeunload', listener);
    inject(DestroyRef).onDestroy(() => view.removeEventListener('beforeunload', listener));
}
