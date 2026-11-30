import * as z from 'zod';

/**
 * Базовые примитивы контракта.
 * Почему здесь, а не в entities: контракт бекенда — инфраструктура (shared/api),
 * и он сквозной (скелет курса содержит уроки), иначе entities импортировали бы друг друга.
 */

/** prisma: `id String @id @default(uuid())` во всех моделях + ParseUUIDPipe в контроллерах */
export const IdSchema = z.uuid();

/** Prisma сериализует DateTime в ISO-строку */
export const IsoDateSchema = z.iso.datetime({ offset: true });

/**
 * Опциональное поле ответа: Prisma отдаёт `null`, class-transformer может опустить ключ.
 * Нормализуем оба варианта в `null`, чтобы в UI была одна проверка.
 *
 * Тип результата явный: на входе — значение, null или отсутствие ключа, на выходе — значение
 * или null. БЫЛО `: any` — и каждое поле с nullable() в выведенных типах контрактов
 * становилось any: TypeScript не ловил обращение к полю, которого может не быть.
 */
export const nullable = <T extends z.ZodType>(
    schema: T,
): z.ZodType<z.output<T> | null, z.input<T> | null | undefined> =>
    schema.nullish().transform((value) => value ?? null);

/**
 * Слаг курса/секции/статьи — 1:1 с `@Matches` в create-article.dto / manage-course*.dto.
 * БЫЛО на фронте: курс `/^[a-z0-9-]+$/` (пропускал «-a-», запрещал «_»), секция — без «_».
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

/** Общий лимит строковых полей `@MaxLength(255)` (title, slug) */
export const TITLE_MAX_LENGTH = 255;
