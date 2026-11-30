import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslocoDirective } from '@jsverse/transloco';

import { type ThemePreference, ThemeStore } from '@shared/theme';
import { IconComponent } from '@shared/ui/icon';
import { uniqueId } from '@shared/utils/lib/unique-id';

/**
 * Сегментированный переключатель темы: Светлая / Тёмная / Системная.
 *
 * Почему сегменты, а не dropdown: вариантов три, все видны сразу, выбор — один клик,
 * а текущее состояние читается без открытия меню.
 * Почему нативные radio: группа, стрелки ←/→, Space, объявление «2 из 3, выбрано»
 * у скринридера — всё «из коробки», без ручной roving-tabindex логики.
 */
@Component({
    selector: 'app-theme-switcher',
    standalone: true,
    imports: [TranslocoDirective, IconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './theme-switcher.component.html',
    styleUrl: './theme-switcher.component.scss',
})
export class ThemeSwitcherComponent {
    protected readonly store = inject(ThemeStore);

    /** Уникальное имя группы: два переключателя на странице не должны делить выбор */
    protected readonly groupName = uniqueId('theme');

    protected select(preference: ThemePreference): void {
        this.store.setPreference(preference);
    }
}
