import * as z from 'zod';

import { IdSchema, IsoDateSchema, nullable } from './common.contract';

/** Единственный источник ролей: раньше UserRole дублировался в jwt.types и profile.types */
/** Идентификатор синтетического аккаунта, не новая серверная роль. */
export const DemoAccountSchema = z.enum(['student', 'author', 'admin']);
export type DemoAccount = z.infer<typeof DemoAccountSchema>;

export const UserRoleSchema = z.enum(['USER', 'ADMIN']);
export const AuthProviderSchema = z.enum(['GOOGLE', 'GITHUB', 'YANDEX']);

export const OAuthAccountSchema = z.object({
    provider: AuthProviderSchema,
    providerId: z.string(),
});

export const UserProfileSchema = z.object({
    id: IdSchema,
    userId: IdSchema,
    username: z.string(),
    firstName: nullable(z.string()),
    lastName: nullable(z.string()),
    avatarUrl: nullable(z.string()),
    bio: nullable(z.string()),
    role: UserRoleSchema,
    accounts: z.array(OAuthAccountSchema).default([]),
    createdAt: IsoDateSchema,
    updatedAt: IsoDateSchema,
});

export const HealthResponseSchema = z.object({
    status: z.string(),
    timestamp: z.string(),
});

export type UserRole = z.infer<typeof UserRoleSchema>;
export type AuthProvider = z.infer<typeof AuthProviderSchema>;
export type OAuthAccount = z.infer<typeof OAuthAccountSchema>;
export type UserProfile = z.infer<typeof UserProfileSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

/** Слаг провайдера в URL `/api/auth/:provider` — производный от enum, а не отдельный литерал */
export type OAuthProviderSlug = Lowercase<AuthProvider>;

/**
 * GET /auth/providers — способы входа, включённые на сервере (ключи в .env), в порядке
 * кнопок. Без ключей Яндекса или Google их кнопки не показываются.
 */
export const AuthProvidersSchema = z.object({
    providers: z.array(z.enum(['yandex', 'github', 'google'])),
});

export type AuthProviders = z.infer<typeof AuthProvidersSchema>;

export interface UpdateProfileDto {
    username?: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string;
    bio?: string;
}

/**
 * update-profile.dto.ts: `^[a-z0-9_]{3,30}$` + зарезервированные имена.
 * БЫЛО на фронте: minLength(2), любые символы → валидная по мнению формы строка давала 400.
 */
export const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;
export const RESERVED_USERNAMES: readonly string[] = [
    'me',
    'admin',
    'api',
    'root',
    'support',
    'settings',
];
export const PROFILE_LIMITS = {
    FIRST_NAME: 50,
    LAST_NAME: 50,
    BIO: 500,
    AVATAR_URL: 2048,
} as const;

/** GET /api/profile/:username — публичный профиль (фронтом пока не используется) */
export const PublicProfileSchema = UserProfileSchema.pick({
    username: true,
    firstName: true,
    lastName: true,
    avatarUrl: true,
    bio: true,
    createdAt: true,
});
export type PublicProfile = z.infer<typeof PublicProfileSchema>;
