import { OAuthProviderSlug } from '@shared/api/contracts';
import { IconName } from '@shared/ui/icon';

export interface OAuthProviderConfig {
    readonly provider: OAuthProviderSlug;
    /** Ключ словаря: «Яндекс ID» / «Yandex ID» */
    readonly label: string;
    readonly icon: IconName;
}

/**
 * Оформление кнопок всех способов входа. КАКИЕ кнопки показать и в каком порядке, решает
 * сервер (GET /api/auth/providers): Яндекс и Google включаются ключами в .env, без
 * правок фронтенда. БЫЛО: Google включался раскомментированием строки в этом файле.
 */
export const OAUTH_PROVIDER_CONFIG: Readonly<Record<OAuthProviderSlug, OAuthProviderConfig>> = {
    yandex: { provider: 'yandex', label: 'auth.providers.yandex', icon: 'logo-yandex' },
    github: { provider: 'github', label: 'auth.providers.github', icon: 'logo-github' },
    google: { provider: 'google', label: 'auth.providers.google', icon: 'logo-google' },
};
