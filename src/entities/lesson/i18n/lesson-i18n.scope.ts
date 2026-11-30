import { provideTranslocoScope } from '@jsverse/transloco';

import type { TranslationImports } from '@shared/i18n';

/** Префикс ключей слайса: в шаблоне — t('lesson.duration') или prefix: 'lesson' */
export const LESSON_I18N_SCOPE = 'lesson';

/**
 * Словарь слайса lesson загружается лениво, только когда на странице есть UI урока,
 * и попадает в чанк этой страницы, а не в стартовый бандл.
 */
const LESSON_TRANSLATIONS: TranslationImports = {
    ru: () => import('./ru.json'),
    en: () => import('./en.json'),
    zh: () => import('./zh.json'),
};

export const provideLessonI18n = (): ReturnType<typeof provideTranslocoScope> =>
    provideTranslocoScope({ scope: LESSON_I18N_SCOPE, loader: LESSON_TRANSLATIONS });
