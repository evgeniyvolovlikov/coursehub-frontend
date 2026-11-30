/** all — разрешена статистика; necessary — только cookie, без которых не работает вход */
export type CookieChoice = 'all' | 'necessary';

export interface StoredCookieChoice {
    readonly choice: CookieChoice;
    /** Редакция Политики cookie, по которой сделан выбор: новая редакция — спрашиваем снова */
    readonly version: string;
}

export const COOKIE_CONSENT_STORAGE_KEY = 'ngalg.cookie-consent';

const isChoice = (value: unknown): value is CookieChoice =>
    value === 'all' || value === 'necessary';

/** Разбор сохранённого выбора; битое значение или старая редакция — выбора нет */
export function parseCookieChoice(raw: string | null, version: string): CookieChoice | null {
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw) as Partial<StoredCookieChoice>;
        return isChoice(parsed.choice) && parsed.version === version ? parsed.choice : null;
    } catch {
        return null;
    }
}
