import { TestBed } from '@angular/core/testing';
import { FormGroup, NonNullableFormBuilder } from '@angular/forms';

import { beforeEach, describe, expect, it } from 'vitest';

import { createBlockGroup } from './article-blocks-form.factory';
import { createInitialArticleForm } from './article-form.factory';
import { toArticlePayload } from './article-payload.mapper';
import { ArticleFormModel } from './manage-article.types';

/**
 * Маппер форма → CreateArticleDto. Бекенд работает с forbidNonWhitelisted и class-validator,
 * поэтому важна не только правильность значений, но и ОТСУТСТВИЕ лишних ключей.
 * Сравниваем через JSON — ровно то, что уйдёт в теле запроса (undefined-ключи исчезают).
 */
const toWire = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

describe('toArticlePayload', () => {
    let fb: NonNullableFormBuilder;

    const createFilledForm = (): FormGroup<ArticleFormModel> => {
        const form = createInitialArticleForm(fb);
        form.patchValue({
            title: '  Сигналы  ',
            slug: ' signals_basics ',
            categoryId: '00000000-0000-4000-8000-000000000300',
            status: 'PUBLISHED',
            level: 'BEGINNER',
            leadText: 'Лид',
            description: 'Описание',
            problemId: null,
            readingTimeMinutes: 7,
            coverImage: { url: 'https://cdn.example.com/c.png', alt: ' Обложка ', caption: null },
            tags: ['THEORY'],
            seo: { description: null, keywords: ['angular'] },
        });
        return form;
    };

    beforeEach(() => {
        fb = TestBed.inject(NonNullableFormBuilder);
    });

    it('обрезает пробелы в текстовых полях', () => {
        const dto = toArticlePayload(createFilledForm());
        expect(dto.title).toBe('Сигналы');
        expect(dto.slug).toBe('signals_basics');
        expect(dto.coverImage?.alt).toBe('Обложка');
    });

    it('B9: пустые nullable-поля уходят как null («очистить»), а не пропадают', () => {
        const form = createFilledForm();
        form.patchValue({ problemId: '   ', coverImage: { url: '', alt: '', caption: null } });

        const wire = toWire(toArticlePayload(form)) as Record<string, unknown>;

        expect(wire['problemId']).toBeNull();
        expect(wire['coverImage']).toBeNull();
    });

    it('необязательные поля без значения отсутствуют в JSON (а не null/"")', () => {
        const wire = toWire(toArticlePayload(createFilledForm())) as {
            coverImage: Record<string, unknown>;
            seo: Record<string, unknown>;
        };

        expect(wire.coverImage).not.toHaveProperty('caption');
        expect(wire.seo).not.toHaveProperty('description');
        expect(wire.seo['keywords']).toEqual(['angular']);
    });

    it('readingTimeMinutes: невалидное или нулевое значение → минимум 1 (@Min(1))', () => {
        const form = createFilledForm();
        form.controls.readingTimeMinutes.setValue(0);
        expect(toArticlePayload(form).readingTimeMinutes).toBe(1);

        form.controls.readingTimeMinutes.setValue(Number.NaN);
        expect(toArticlePayload(form).readingTimeMinutes).toBe(1);

        form.controls.readingTimeMinutes.setValue(4.6);
        expect(toArticlePayload(form).readingTimeMinutes).toBe(5);
    });

    it('блоки: только { type, data } — без клиентских ключей (forbidNonWhitelisted)', () => {
        const form = createFilledForm();
        form.controls.blocks.push(
            createBlockGroup(fb, 'CODE', {
                code: 'signal(0)',
                language: 'TYPESCRIPT',
                filename: '',
            }),
        );
        form.controls.blocks.push(
            createBlockGroup(fb, 'IMAGE', { url: 'https://cdn.example.com/a.png', alt: 'Схема' }),
        );

        const { blocks } = toWire(toArticlePayload(form)) as { blocks: object[] };

        expect(blocks).toEqual([
            { type: 'CODE', data: { code: 'signal(0)', language: 'TYPESCRIPT' } },
            { type: 'IMAGE', data: { url: 'https://cdn.example.com/a.png', alt: 'Схема' } },
        ]);
        for (const block of blocks) {
            expect(Object.keys(block).sort()).toEqual(['data', 'type']);
        }
    });

    it('B8: COMPLEXITY.description и FEATURES.sectionTitle всегда присутствуют', () => {
        const form = createFilledForm();
        form.controls.blocks.push(
            createBlockGroup(fb, 'COMPLEXITY', {
                time: 'O(n)',
                space: 'O(1)',
                description: 'Линейно',
            }),
        );
        form.controls.blocks.push(
            createBlockGroup(fb, 'FEATURES', {
                sectionTitle: 'Плюсы',
                items: [{ title: ' Быстро ', description: ' Очень ' }],
            }),
        );

        const [complexity, features] = toArticlePayload(form).blocks;

        expect(complexity).toEqual({
            type: 'COMPLEXITY',
            data: { time: 'O(n)', space: 'O(1)', description: 'Линейно' },
        });
        expect(features).toEqual({
            type: 'FEATURES',
            data: { sectionTitle: 'Плюсы', items: [{ title: 'Быстро', description: 'Очень' }] },
        });
    });

    it('невалидный enum в блоке падает на клиенте, а не 400-кой на сервере', () => {
        const form = createFilledForm();
        const block = createBlockGroup(fb, 'TEXT', { format: 'MARKDOWN', content: 'x' });
        block.controls.data.patchValue({ format: 'RTF' });
        form.controls.blocks.push(block);

        expect(() => toArticlePayload(form)).toThrow();
    });

    it('код статьи уходит парой с приоритетом, уроки — нет (у них отдельный PUT)', () => {
        const form = createFilledForm();
        form.controls.code.setValue({
            kind: 'GLOSSARY',
            kindNumber: '8',
            priority: 'P1',
            lessons: '28',
        });

        const wire = toWire(toArticlePayload(form)) as Record<string, unknown>;

        expect(wire['kind']).toBe('GLOSSARY');
        expect(wire['kindNumber']).toBe(8);
        expect(wire['priority']).toBe('P1');
        expect(wire).not.toHaveProperty('lessons');
        expect(wire).not.toHaveProperty('code');
    });

    it('статья без кода: null у всей пары — «убрать код» в PATCH', () => {
        const wire = toWire(toArticlePayload(createFilledForm())) as Record<string, unknown>;
        expect(wire['kind']).toBeNull();
        expect(wire['kindNumber']).toBeNull();
        expect(wire['priority']).toBeNull();
    });

    it('обложка без подписи alt получает заголовок статьи (@IsNotEmpty)', () => {
        const form = createFilledForm();
        form.patchValue({ coverImage: { url: 'https://cdn.example.com/c.png', alt: ' ' } });
        expect(toArticlePayload(form).coverImage?.alt).toBe('Сигналы');
    });

    it('форма без обложки валидна: черновики из seed сохраняются', () => {
        const form = createFilledForm();
        form.patchValue({ coverImage: { url: '', alt: '', caption: null } });
        expect(form.controls.coverImage.valid).toBe(true);
    });
});
