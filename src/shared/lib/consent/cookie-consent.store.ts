import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

import { LEGAL_VERSION } from '../../config/legal.config';
import {
    COOKIE_CONSENT_STORAGE_KEY,
    type CookieChoice,
    type StoredCookieChoice,
    parseCookieChoice,
} from './cookie-choice';

/**
 * Выбор посетителя в уведомлении о cookie. Необходимые cookie (вход) работают всегда;
 * от выбора зависит только своя статистика посещений (AnalyticsService).
 * Пока выбора нет, статистика не отправляется. Хранится в localStorage этого браузера —
 * у гостя нет учётной записи, где его сохранить.
 * На сервере (SSR) выбора нет и уведомление не рендерится: его показывает браузер
 * после загрузки, иначе у каждого, кто уже выбрал, оно мелькало бы при гидратации.
 */
@Injectable({ providedIn: 'root' })
export class CookieConsentStore {
    private readonly storage = isPlatformBrowser(inject(PLATFORM_ID))
        ? inject(DOCUMENT).defaultView?.localStorage
        : undefined;
    private readonly choiceState = signal<CookieChoice | null>(this.read());

    readonly choice = this.choiceState.asReadonly();
    /** Нужно ли спросить: выбора ещё нет (только в браузере) */
    readonly needsChoice = computed(
        () => this.storage !== undefined && this.choiceState() === null,
    );
    readonly analyticsAllowed = computed(() => this.choiceState() === 'all');

    accept(): void {
        this.save('all');
    }

    acceptNecessaryOnly(): void {
        this.save('necessary');
    }

    /** «Изменить выбор» на странице Политики cookie: уведомление появится снова */
    reset(): void {
        this.choiceState.set(null);
        try {
            this.storage?.removeItem(COOKIE_CONSENT_STORAGE_KEY);
        } catch {
            /* приватный режим: выбор просто не сохранится */
        }
    }

    private save(choice: CookieChoice): void {
        this.choiceState.set(choice);
        try {
            const value: StoredCookieChoice = { choice, version: LEGAL_VERSION };
            this.storage?.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(value));
        } catch {
            /* приватный режим: выбор действует до закрытия вкладки */
        }
    }

    private read(): CookieChoice | null {
        try {
            return parseCookieChoice(
                this.storage?.getItem(COOKIE_CONSENT_STORAGE_KEY) ?? null,
                LEGAL_VERSION,
            );
        } catch {
            return null;
        }
    }
}
