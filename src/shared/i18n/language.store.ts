import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import { DEFAULT_LANG, LANG_META, LANG_OPTIONS, type Lang, isEnabledLang } from './i18n.config';

const STORAGE_KEY = 'ngalg.lang';

/**
 * Единственная точка смены языка. Компоненты не вызывают setActiveLang напрямую:
 * иначе сигнал lang, <html lang> и сохранённый выбор разойдутся.
 */
@Injectable({ providedIn: 'root' })
export class LanguageStore {
    private readonly transloco = inject(TranslocoService);
    private readonly document = inject(DOCUMENT);

    private readonly langState = signal<Lang>(DEFAULT_LANG);
    private readonly switchingState = signal(false);

    readonly lang = this.langState.asReadonly();
    readonly isSwitching = this.switchingState.asReadonly();
    readonly options = LANG_OPTIONS;
    /** Выбирать не из чего (включён один язык) — переключатель не показывается */
    readonly canSwitch = LANG_OPTIONS.length > 1;
    /** Метаданные активного языка (флаг, подписи) — для кнопки переключателя */
    readonly current = computed(() => ({ code: this.langState(), ...LANG_META[this.langState()] }));

    /** Вызывается из provideAppInitializer: словарь загружен ДО первого рендера — без мигания ключей */
    async init(): Promise<void> {
        try {
            await this.apply(this.detect());
        } catch {
            // Чанк языка не загрузился (сеть) — стартуем на языке по умолчанию
            await this.apply(DEFAULT_LANG);
        }
    }

    /** Бросает ошибку, если словарь не загрузился: язык при этом остаётся прежним */
    async setLang(lang: Lang): Promise<void> {
        if (!isEnabledLang(lang) || lang === this.langState() || this.switchingState()) return;
        await this.apply(lang);
        this.persist(lang);
    }

    private async apply(lang: Lang): Promise<void> {
        this.switchingState.set(true);
        try {
            // Сначала загрузка, потом переключение: иначе на мгновение видны ключи вместо текста
            await firstValueFrom(this.transloco.load(lang));
            this.transloco.setActiveLang(lang);
            this.langState.set(lang);
            // Скринридеры, переносы и шрифты (китайский!) зависят от lang
            this.document.documentElement.lang = lang;
        } finally {
            this.switchingState.set(false);
        }
    }

    /**
     * Сохранённый выбор → язык браузера → русский. Учитываются только включённые языки:
     * у посетителя, выбравшего English до отключения, сайт откроется на русском.
     */
    private detect(): Lang {
        const saved = this.read();
        if (isEnabledLang(saved)) return saved;

        // На сервере navigator есть не всегда, а language у него может не быть
        const browser = this.document.defaultView?.navigator?.language?.slice(0, 2);
        return isEnabledLang(browser) ? browser : DEFAULT_LANG;
    }

    // localStorage недоступен в приватном режиме части браузеров и при SSR
    private read(): string | null {
        try {
            return this.document.defaultView?.localStorage.getItem(STORAGE_KEY) ?? null;
        } catch {
            return null;
        }
    }

    private persist(lang: Lang): void {
        try {
            this.document.defaultView?.localStorage.setItem(STORAGE_KEY, lang);
        } catch {
            /* выбор просто не сохранится между сессиями */
        }
    }
}
