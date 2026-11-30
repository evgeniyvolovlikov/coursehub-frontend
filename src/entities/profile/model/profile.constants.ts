import { AuthProvider } from '@shared/api/contracts';

/** Названия сервисов — бренды, на все языки одинаковые, кроме «Яндекс ID» / «Yandex ID» */
export const AUTH_PROVIDER_LABELS = {
    GOOGLE: 'auth.providers.google',
    GITHUB: 'auth.providers.github',
    YANDEX: 'auth.providers.yandex',
} satisfies Record<AuthProvider, string>;
