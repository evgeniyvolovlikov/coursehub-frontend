/**
 * Функции, выключенные на время запуска (минимум персональных данных и публичного
 * контента, см. claude/roadmap.md «Решения на старт»). Код не удаляется: выключенная
 * функция просто не подключается — маршрутов нет (адрес уводит на главную), пунктов
 * меню, кнопок и форм не видно, запросов к её API фронт не делает.
 *
 * Каждый флаг включается в паре с переменной бэкенда <NAME>_ENABLED=true: без неё
 * эндпоинты функции отвечают 404.
 */
import type { FeatureFlags } from './features.types';

export type { FeatureFlags } from './features.types';

export const FEATURES: FeatureFlags = {
    newsletter: false,
    certificates: false,
    reviews: true,
    comments: false,
    support: false,
    contentEditor: true,
};
