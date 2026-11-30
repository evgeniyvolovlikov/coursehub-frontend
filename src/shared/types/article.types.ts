/**
 * @deprecated Шим на время миграции: типы теперь выводятся из Zod-схем в @shared/api/contracts.
 * Замените импорты и удалите файл (eslint: no-restricted-imports на @shared/types/*).
 */
export * from '../api/contracts/article.contract';
/** @deprecated алиас старого имени */
export type { ArticleBlock as ArticleContentBlock } from '../api/contracts/article.contract';
