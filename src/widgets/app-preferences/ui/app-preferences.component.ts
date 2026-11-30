import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslocoDirective } from '@jsverse/transloco';

import { LanguageSwitcherComponent } from '@features/switch-language';
import { ThemeSwitcherComponent } from '@features/switch-theme';

import { LanguageStore } from '@shared/i18n';
import { CardComponent } from '@shared/ui/card';
import { IconComponent } from '@shared/ui/icon';
import { SettingRowComponent } from '@shared/ui/setting-row';

/**
 * Блок «Настройки интерфейса» во вкладке «Аккаунт».
 * Виджет только компонует фичи: язык и тема живут в своих сторах и применяются
 * мгновенно, поэтому кнопки «Сохранить» нет — нечего подтверждать.
 * Строка «Язык» скрыта, пока включён один язык (ENABLED_LANGS).
 */
@Component({
    selector: 'app-app-preferences',
    standalone: true,
    imports: [
        TranslocoDirective,
        CardComponent,
        IconComponent,
        SettingRowComponent,
        LanguageSwitcherComponent,
        ThemeSwitcherComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './app-preferences.component.html',
    styleUrl: './app-preferences.component.scss',
})
export class AppPreferencesComponent {
    protected readonly languages = inject(LanguageStore);
}
