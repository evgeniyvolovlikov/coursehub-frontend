import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

import { type Lang, LanguageStore } from '@shared/i18n';
import { DropdownComponent } from '@shared/ui/dropdown';
import { IconComponent } from '@shared/ui/icon';
import { ToastStore } from '@shared/ui/toast';

/** Пункты меню, по которым ходит стрелочная навигация */
const MENU_ITEM_SELECTOR = '[role="menuitemradio"]:not([disabled])';

/**
 * Переключатель языка на общем DropdownComponent: флаг + эндоним.
 *
 * Доступность (WAI-ARIA menu pattern):
 *  - пункты — role="menuitemradio" + aria-checked: скринридер объявляет «выбрано»;
 *  - стрелки ↑/↓, Home/End ходят по пунктам; Escape и клик снаружи закрывает dropdown;
 *  - при открытии фокус встаёт на текущий язык (dropdown фокусирует aria-checked="true");
 *  - флаги декоративные (alt=""): язык называет текст, а не картинка;
 *  - lang на каждом пункте — «English» читается английским голосом, «中文» — китайским.
 */
@Component({
    selector: 'app-language-switcher',
    standalone: true,
    imports: [TranslocoDirective, DropdownComponent, IconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './language-switcher.component.html',
    styleUrl: './language-switcher.component.scss',
})
export class LanguageSwitcherComponent {
    protected readonly store = inject(LanguageStore);
    private readonly transloco = inject(TranslocoService);
    private readonly toast = inject(ToastStore);

    protected async select(lang: Lang, dropdown: DropdownComponent): Promise<void> {
        // Закрываем сразу: смена языка асинхронна, меню не должно «висеть» на время загрузки
        dropdown.close();

        try {
            await this.store.setLang(lang);
        } catch {
            this.toast.error(this.transloco.translate('errors.languageLoad'));
        }
    }

    /** ↑/↓ — соседний пункт по кругу, Home/End — первый/последний */
    protected onMenuKeydown(event: KeyboardEvent): void {
        const menu = event.currentTarget as HTMLElement;
        const items = Array.from(menu.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR));
        if (items.length === 0) return;

        const current = items.indexOf(menu.ownerDocument.activeElement as HTMLElement);
        const last = items.length - 1;

        const next: Record<string, number> = {
            ArrowDown: current >= last ? 0 : current + 1,
            ArrowUp: current <= 0 ? last : current - 1,
            Home: 0,
            End: last,
        };

        const index = next[event.key];
        if (index === undefined) return;

        event.preventDefault();
        items[index]?.focus();
    }
}
