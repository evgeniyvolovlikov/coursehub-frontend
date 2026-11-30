import { describe, expect, it } from 'vitest';

import { LANDING_EN } from './landing.en';
import { LANDING_RU } from './landing.ru';
import { LANDING_ZH } from './landing.zh';
import { templateLandingCopy } from './template-landing.copy';

describe('public CourseHub landing', () => {
    it.each([
        { lang: 'ru' as const, dictionary: LANDING_RU, title: 'вашего курса' },
        { lang: 'en' as const, dictionary: LANDING_EN, title: 'course title' },
        { lang: 'zh' as const, dictionary: LANDING_ZH, title: '课程名称' },
    ])('сохраняет нейтральное содержание на $lang', ({ lang, dictionary, title }) => {
        const copy = templateLandingCopy(dictionary, lang);
        expect(copy.hero.titleAccent).toBe(title);
        expect(copy.footer.owner).toBe('CourseHub');
        expect(copy.portfolio.title).toBeTruthy();
        expect(JSON.stringify(dictionary)).not.toMatch(
            /StudioSlot|ngalg\.dev|modern-angular|Современный Angular/i,
        );
        expect(copy.program.modules['01'].title).toBeTruthy();
        expect(copy.program.modules['02'].title).toBeTruthy();
    });
});

describe('форматирование программы обучения', () => {
    it.each([
        [0, 0, '0 уроков · 0 мин'],
        [1, 5 / 60, '1 урок · 5 мин'],
        [2, 10 / 60, '2 урока · 10 мин'],
        [4, 20 / 60, '4 урока · 20 мин'],
        [5, 1, '5 уроков · 1 ч'],
        [11, 1.5, '11 уроков · 1 ч 30 мин'],
        [21, 2, '21 урок · 2 ч'],
        [22, 2, '22 урока · 2 ч'],
        [25, 2, '25 уроков · 2 ч'],
    ])('форматирует %i уроков и %f часов', (lessons, hours, expected) => {
        expect(LANDING_RU.program.moduleMeta(lessons, hours)).toBe(expected);
    });

    it('сохраняет локализацию английского и китайского словарей', () => {
        expect(LANDING_EN.program.moduleMeta(1, 5 / 60)).toBe('1 lesson · 5 min');
        expect(LANDING_EN.program.moduleMeta(4, 1.5)).toBe('4 lessons · 1 h 30 min');
        expect(LANDING_ZH.program.moduleMeta(4, 20 / 60)).toBe('4 课时 · 20 分钟');
    });
});
