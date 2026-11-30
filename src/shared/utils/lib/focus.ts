const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

/** Видимые элементы внутри контейнера, до которых можно дойти клавишей Tab */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.offsetParent !== null,
    );
}

/** Фокус на первый доступный элемент контейнера, а если его нет — на сам контейнер */
export function focusFirst(container: HTMLElement): void {
    (getFocusableElements(container)[0] ?? container).focus();
}

/**
 * Фокус-трап: Tab / Shift+Tab не выпускают фокус за пределы контейнера.
 * Контейнер должен иметь tabindex="-1", чтобы на него можно было поставить фокус.
 */
export function trapTabKey(event: KeyboardEvent, container: HTMLElement): void {
    if (event.key !== 'Tab') {
        return;
    }

    const focusable = getFocusableElements(container);
    if (!focusable.length) {
        event.preventDefault();
        container.focus();
        return;
    }

    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    const active = container.ownerDocument.activeElement;
    const isOutside = !container.contains(active);

    if (event.shiftKey) {
        if (active === first || active === container || isOutside) {
            event.preventDefault();
            last.focus();
        }
    } else if (active === last || isOutside) {
        event.preventDefault();
        first.focus();
    }
}
