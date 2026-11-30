import { type EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';

import { ThemeStore } from './theme.store';

/**
 * Создаёт ThemeStore при старте: подписка на тему ОС и эффект применения
 * должны работать с первой секунды, а не с момента открытия настроек.
 */
export function provideTheme(): EnvironmentProviders {
    return provideAppInitializer(() => {
        inject(ThemeStore);
    });
}
