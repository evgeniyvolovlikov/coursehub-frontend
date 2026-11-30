import { isPlatformBrowser } from '@angular/common';
import {
    DOCUMENT,
    DestroyRef,
    Injectable,
    PLATFORM_ID,
    computed,
    effect,
    inject,
    signal,
} from '@angular/core';

import {
    DEFAULT_THEME_PREFERENCE,
    type ResolvedTheme,
    THEME_OPTIONS,
    THEME_STORAGE_KEY,
    type ThemePreference,
    isThemePreference,
} from './theme.config';

const DARK_QUERY = '(prefers-color-scheme: dark)';
/** Класс на <html>, который на один кадр отключает transition (см. _theme.scss) */
const SWITCHING_CLASS = 'theme-switching';

/**
 * Тема оформления. Единственный источник правды — сигнал preference;
 * resolved вычисляется из него и системной темы, а применение к DOM — эффект.
 *
 * Первый кадр тему ставит inline-скрипт в index.html (до Angular), стор лишь
 * подхватывает то же значение — поэтому при загрузке нет «вспышки» светлой темы.
 *
 * SSR: на сервере тема не применяется вовсе. Сервер не знает выбор пользователя
 * (он в localStorage), а data-theme и класс theme-switching, записанные в HTML,
 * ломали бы клиент: класс остался бы навсегда и отключил все transition.
 */
@Injectable({ providedIn: 'root' })
export class ThemeStore {
    private readonly document = inject(DOCUMENT);
    private readonly window = this.document.defaultView;
    private readonly media = this.window?.matchMedia?.(DARK_QUERY) ?? null;

    private readonly preferenceState = signal<ThemePreference>(this.read());
    private readonly systemThemeState = signal<ResolvedTheme>(
        this.media?.matches ? 'dark' : 'light',
    );

    readonly preference = this.preferenceState.asReadonly();
    /** Тема ОС — для подсказки «Сейчас: тёмная» у варианта «Системная» */
    readonly systemTheme = this.systemThemeState.asReadonly();
    readonly resolved = computed<ResolvedTheme>(() => {
        const preference = this.preferenceState();
        return preference === 'system' ? this.systemThemeState() : preference;
    });
    readonly options = THEME_OPTIONS;

    constructor() {
        if (!isPlatformBrowser(inject(PLATFORM_ID))) return;

        // ОС переключилась (авто-тёмная вечером) — при 'system' интерфейс следует за ней сразу
        const onSystemChange = (event: MediaQueryListEvent): void =>
            this.systemThemeState.set(event.matches ? 'dark' : 'light');
        this.media?.addEventListener('change', onSystemChange);
        inject(DestroyRef).onDestroy(() =>
            this.media?.removeEventListener('change', onSystemChange),
        );

        effect(() => this.apply(this.resolved()));
    }

    setPreference(preference: ThemePreference): void {
        this.preferenceState.set(preference);
        this.persist(preference);
    }

    private apply(theme: ResolvedTheme): void {
        const root = this.document.documentElement;
        if (root.dataset['theme'] === theme) return;

        // Без этого каждый элемент с transition «переливается» по 250 мс в свою сторону
        root.classList.add(SWITCHING_CLASS);
        root.dataset['theme'] = theme;
        // Нативные контролы, скроллбары и автозаполнение браузера тоже меняют схему
        root.style.colorScheme = theme;

        // Два кадра: первый — применить стили без анимаций, второй — вернуть анимации
        this.window?.requestAnimationFrame(() =>
            this.window?.requestAnimationFrame(() => root.classList.remove(SWITCHING_CLASS)),
        );
    }

    // localStorage недоступен в приватном режиме части браузеров: тема работает в рамках сессии
    private read(): ThemePreference {
        try {
            const saved = this.window?.localStorage.getItem(THEME_STORAGE_KEY);
            return isThemePreference(saved) ? saved : DEFAULT_THEME_PREFERENCE;
        } catch {
            return DEFAULT_THEME_PREFERENCE;
        }
    }

    private persist(preference: ThemePreference): void {
        try {
            this.window?.localStorage.setItem(THEME_STORAGE_KEY, preference);
        } catch {
            /* выбор не сохранится между сессиями */
        }
    }
}
