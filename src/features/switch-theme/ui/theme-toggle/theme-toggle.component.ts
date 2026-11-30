import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { TranslocoDirective } from '@jsverse/transloco';

import { type ResolvedTheme, ThemeStore } from '@shared/theme';
import { IconComponent } from '@shared/ui/icon';

/**
 * Компактный переключатель темы в один клик: светлая ⇄ тёмная.
 * Для плавающих кнопок и шапок, где нет места под сегменты ThemeSwitcher.
 *
 * Работает через тот же ThemeStore, что и настройки аккаунта: выбор сохраняется,
 * а сегментированный переключатель в настройках сразу показывает новое значение.
 * Клик фиксирует явную тему — вернуть «Системную» можно в настройках.
 *
 * Иконка показывает, куда переключит клик (луна в светлой теме, солнце в тёмной),
 * а aria-label называет действие: «Включить тёмную тему».
 */
@Component({
    selector: 'app-theme-toggle',
    standalone: true,
    imports: [TranslocoDirective, IconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <ng-container *transloco="let t; prefix: 'preferences.theme.toggle'">
            @let label = next() === 'dark' ? t('toDark') : t('toLight');
            <button
                type="button"
                class="theme-toggle"
                [attr.aria-label]="label"
                [title]="label"
                (click)="toggle()"
            >
                <app-icon
                    [name]="next() === 'dark' ? 'moon' : 'sun'"
                    size="m"
                />
            </button>
        </ng-container>
    `,
    styleUrl: './theme-toggle.component.scss',
})
export class ThemeToggleComponent {
    private readonly store = inject(ThemeStore);

    /** Тема, которая включится по клику. От resolved: при «Системной» учитывается тема ОС */
    protected readonly next = computed<ResolvedTheme>(() =>
        this.store.resolved() === 'dark' ? 'light' : 'dark',
    );

    protected toggle(): void {
        this.store.setPreference(this.next());
    }
}
