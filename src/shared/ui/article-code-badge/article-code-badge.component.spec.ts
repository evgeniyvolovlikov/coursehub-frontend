import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, settle } from '../../../testing/ui';
import type { ArticleKind } from '../../api/contracts';
import { ArticleCodeBadgeComponent } from './article-code-badge.component';

describe('ArticleCodeBadgeComponent', () => {
    async function setup(
        inputs: { code: string; kind: ArticleKind } & Record<string, unknown>,
    ): Promise<ComponentFixture<ArticleCodeBadgeComponent>> {
        const fixture = TestBed.createComponent(ArticleCodeBadgeComponent);
        for (const [name, value] of Object.entries(inputs)) {
            fixture.componentRef.setInput(name, value);
        }
        await settle(fixture);
        return fixture;
    }

    it('показывает код статьи', async () => {
        const fixture = await setup({ code: 'Гл-08', kind: 'GLOSSARY' });

        expect(host(fixture).textContent?.trim()).toBe('Гл-08');
    });

    it.each<[ArticleKind, string, string]>([
        ['GLOSSARY', 'code-badge--glossary', 'Глоссарий'],
        ['CHEATSHEET', 'code-badge--cheatsheet', 'Шпаргалка'],
        ['ALGORITHM', 'code-badge--algorithm', 'Алгоритм'],
        ['INTERVIEW_TASK', 'code-badge--interview-task', 'Задача с собеседования'],
    ])('%s: класс %s и подсказка «%s»', async (kind, className, hint) => {
        const fixture = await setup({ code: 'X-01', kind });

        expect(host(fixture).classList).toContain('code-badge');
        expect(host(fixture).classList).toContain(className);
        expect(host(fixture).getAttribute('title')).toBe(hint);
    });

    it('запланированная статья: приглушённый класс и «· в работе» в подсказке', async () => {
        const fixture = await setup({ code: 'Зд-20', kind: 'INTERVIEW_TASK', planned: true });

        expect(host(fixture).classList).toContain('code-badge--planned');
        expect(host(fixture).getAttribute('title')).toBe('Задача с собеседования · в работе');
    });

    it('hintText заменяет название типа в подсказке', async () => {
        const fixture = await setup({ code: 'Гл-08', kind: 'GLOSSARY', hintText: 'linkedSignal' });

        expect(host(fixture).getAttribute('title')).toBe('linkedSignal');
    });
});
