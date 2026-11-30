import { describe, expect, it } from 'vitest';

import {
    DEFAULT_LANG,
    ENABLED_LANGS,
    LANGS,
    LANG_OPTIONS,
    isEnabledLang,
    isLang,
} from './i18n.config';

describe('i18n.config: языки на старте', () => {
    it('включён только русский, он же язык по умолчанию', () => {
        expect(ENABLED_LANGS).toEqual(['ru']);
        expect(DEFAULT_LANG).toBe('ru');
        expect(ENABLED_LANGS).toContain(DEFAULT_LANG);
    });

    it('переключатель предлагает только включённые языки', () => {
        expect(LANG_OPTIONS.map((option) => option.code)).toEqual([...ENABLED_LANGS]);
    });

    it('словари en/zh остаются, но выбрать их нельзя', () => {
        expect(LANGS).toEqual(['ru', 'en', 'zh']);
        expect(isLang('en')).toBe(true);
        expect(isEnabledLang('en')).toBe(false);
        expect(isEnabledLang('zh')).toBe(false);
        expect(isEnabledLang('ru')).toBe(true);
        expect(isEnabledLang('de')).toBe(false);
        expect(isEnabledLang(null)).toBe(false);
    });

    it('каждый включённый язык известен', () => {
        for (const lang of ENABLED_LANGS) expect(isLang(lang)).toBe(true);
    });
});
