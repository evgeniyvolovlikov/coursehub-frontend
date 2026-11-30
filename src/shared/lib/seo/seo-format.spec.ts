import { describe, expect, it } from 'vitest';

import {
    absoluteApiUrl,
    canonicalUrl,
    clampDescription,
    courseJsonLd,
    ogLocale,
    serializeJsonLd,
} from './seo-format';

describe('seo-format', () => {
    it('canonical — без query, hash и хвостового слэша', () => {
        expect(canonicalUrl('https://example.com', '/courses/x?lesson=1&comment=2#c')).toBe(
            'https://example.com/courses/x',
        );
        expect(canonicalUrl('https://example.com/', '/courses/x/')).toBe(
            'https://example.com/courses/x',
        );
        expect(canonicalUrl('https://example.com', '/')).toBe('https://example.com');
    });

    it('адрес API: относительный apiUrl — от origin сайта, абсолютный — как есть', () => {
        expect(absoluteApiUrl('https://example.com', '/api', '/og/courses/x')).toBe(
            'https://example.com/api/og/courses/x',
        );
        expect(
            absoluteApiUrl('https://example.com', 'https://api.example.com', 'og/courses/x'),
        ).toBe('https://api.example.com/og/courses/x');
    });

    it('описание — в одну строку и не длиннее 160 символов', () => {
        expect(clampDescription('  Курс\n по   Angular ')).toBe('Курс по Angular');
        const long = clampDescription('слово '.repeat(60));
        expect(long.length).toBeLessThanOrEqual(160);
        expect(long.endsWith('…')).toBe(true);
    });

    it('JSON-LD не может закрыть тег script', () => {
        const json = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
        expect(json).not.toContain('</script>');
        expect(JSON.parse(json)).toEqual({ name: '</script><script>alert(1)</script>' });
    });

    it('Course: провайдер — origin сайта, картинка — если есть', () => {
        const data = courseJsonLd({
            name: 'Основы управления проектами',
            description: 'Планирование проекта',
            url: 'https://example.com/courses/demo-project-management',
            lessonsCount: 4,
            inLanguage: 'ru',
            image: null,
        });
        expect(data['@type']).toBe('Course');
        expect(data['provider']).toEqual({
            '@type': 'Organization',
            name: 'CourseHub',
            url: 'https://example.com',
        });
        expect('image' in data).toBe(false);
    });

    it('og:locale по языку интерфейса', () => {
        expect(ogLocale('en')).toBe('en_US');
        expect(ogLocale('xx')).toBe('ru_RU');
    });
});
