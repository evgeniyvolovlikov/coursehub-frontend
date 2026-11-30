import type { LandingDictionary } from '../landing.types';
import { createTemplateDictionary } from './template-landing.copy';

export const LANDING_RU: LandingDictionary = {
    ...createTemplateDictionary('ru'),
    common: {
        startFree: 'Каталог курсов',
        viewProgram: 'Как это работает',
    },

    header: {
        navLabel: 'Разделы страницы',
        nav: {
            inside: 'Возможности',
            program: 'Для кого',
            portfolio: 'Проект',
            faq: 'Вопросы',
        },
    },

    hero: {
        chip: 'ПЛАТФОРМА ДЛЯ СОЗДАНИЯ КУРСОВ',
        titleStart: 'Создавайте ',
        titleAccent: 'свои онлайн-курсы',
        titleEnd: '',
        subtitle: 'Один интерфейс для подготовки программы, уроков и учебных материалов.',
        primaryCta: 'Каталог курсов',
        micro: 'Демонстрационный проект · без реальных платежей',
        author: {
            label: 'CourseHub',
            name: 'CourseHub',
            role: '',
        },
        graph: {
            ariaLabel: 'Граф связей между авторами, курсами, уроками и материалами',
        },
        stats: [],
    },
};
