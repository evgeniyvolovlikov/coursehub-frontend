import type { IconName } from '../../shared/ui/icon';

/** Выбор пользователя. 'system' — следовать настройке ОС (prefers-color-scheme) */
export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

/** Фактически применённая тема — то, что стоит в <html data-theme> */
export type ResolvedTheme = Exclude<ThemePreference, 'system'>;

export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';

/**
 * Ключ localStorage. ДОЛЖЕН совпадать со скриптом в index.html, который ставит тему
 * до загрузки Angular (иначе тёмная тема «мигает» светлой при каждом открытии).
 */
export const THEME_STORAGE_KEY = 'ngalg.theme';

export interface ThemeOption {
    readonly value: ThemePreference;
    readonly icon: IconName;
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
    { value: 'light', icon: 'sun' },
    { value: 'dark', icon: 'moon' },
    { value: 'system', icon: 'monitor' },
];

export const isThemePreference = (value: unknown): value is ThemePreference =>
    THEME_PREFERENCES.includes(value as ThemePreference);
