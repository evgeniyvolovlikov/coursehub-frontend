/**
 * @deprecated Шим на время миграции: типы теперь выводятся из Zod-схем в @shared/api/contracts.
 * Замените импорты и удалите файл (eslint: no-restricted-imports на @shared/types/*).
 */
export * from '../api/contracts/profile.contract';
/** @deprecated OAuthAccount целиком; Pick был лишним */
export type { OAuthAccount as AuthAccount } from '../api/contracts/profile.contract';
