import { TestBed } from '@angular/core/testing';
import { FormGroup, NonNullableFormBuilder } from '@angular/forms';

import { beforeEach, describe, expect, it } from 'vitest';

import {
    ArticleCodeForm,
    articleCodeValidator,
    lessonNumbersOf,
    toArticleCodePayload,
} from './article-code.form';

describe('код статьи и уроки в редакторе', () => {
    let form: FormGroup<ArticleCodeForm>;

    beforeEach(() => {
        const fb = TestBed.inject(NonNullableFormBuilder);
        form = fb.group(
            {
                kind: fb.control<string | null>(null),
                kindNumber: fb.control(''),
                priority: fb.control<string | null>(null),
                lessons: fb.control(''),
            },
            { validators: [articleCodeValidator] },
        );
    });

    it('статья без кода и без уроков — валидна, код в теле — null', () => {
        expect(form.errors).toBeNull();
        expect(toArticleCodePayload(form.getRawValue())).toEqual({
            kind: null,
            kindNumber: null,
            priority: null,
        });
    });

    it('Гл-08 к уроку 28', () => {
        form.setValue({ kind: 'GLOSSARY', kindNumber: '8', priority: 'P1', lessons: '28' });
        expect(form.errors).toBeNull();
        expect(toArticleCodePayload(form.getRawValue())).toEqual({
            kind: 'GLOSSARY',
            kindNumber: 8,
            priority: 'P1',
        });
        expect(lessonNumbersOf(form.getRawValue())).toEqual([28]);
    });

    it('код задаётся парой', () => {
        form.patchValue({ kind: 'GLOSSARY', lessons: '28' });
        expect(form.errors).toEqual({ codeIncomplete: true });
        form.patchValue({ kind: null, kindNumber: '8', lessons: '' });
        expect(form.errors).toEqual({ codeIncomplete: true });
    });

    it('номер 1..99, только целые', () => {
        form.patchValue({ kind: 'ALGORITHM', lessons: '13', kindNumber: '100' });
        expect(form.errors).toEqual({ kindNumberRange: true });
        form.patchValue({ kindNumber: '0' });
        expect(form.errors).toEqual({ kindNumberRange: true });
        form.patchValue({ kindNumber: '2.5' });
        expect(form.errors).toEqual({ kindNumberRange: true });
    });

    it('статье с кодом нужен урок; мусор в номерах уроков — ошибка', () => {
        form.patchValue({ kind: 'INTERVIEW_TASK', kindNumber: '20' });
        expect(form.errors).toEqual({ lessonsRequired: true });
        form.patchValue({ lessons: '28, abc' });
        expect(form.errors).toEqual({ lessonsInvalid: true });
        form.patchValue({ lessons: '12–14, 28' });
        expect(form.errors).toBeNull();
        expect(lessonNumbersOf(form.getRawValue())).toEqual([12, 13, 14, 28]);
    });

    it('приоритет без кода не отправляется', () => {
        form.patchValue({ priority: 'P2' });
        expect(toArticleCodePayload(form.getRawValue()).priority).toBeNull();
    });
});
