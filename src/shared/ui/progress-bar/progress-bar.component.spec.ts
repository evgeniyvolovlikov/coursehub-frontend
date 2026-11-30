import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, query, settle, text } from '../../../testing/ui';
import { ProgressBarComponent } from './progress-bar.component';

describe('ProgressBarComponent', () => {
    async function setup(
        inputs: Record<string, unknown> = {},
    ): Promise<ComponentFixture<ProgressBarComponent>> {
        const fixture = TestBed.createComponent(ProgressBarComponent);
        for (const [name, value] of Object.entries(inputs)) {
            fixture.componentRef.setInput(name, value);
        }
        await settle(fixture);
        return fixture;
    }

    const bar = (fixture: ComponentFixture<ProgressBarComponent>): HTMLElement =>
        query(host(fixture), '[role="progressbar"]');

    it('значение: aria-valuenow, ширина заливки и подпись', async () => {
        const fixture = await setup({ value: 37 });

        expect(bar(fixture).getAttribute('aria-valuenow')).toBe('37');
        expect(query(host(fixture), '.progress-bar__fill').style.width).toBe('37%');
        expect(text(query(host(fixture), '.progress-bar__text'))).toBe('37%');
    });

    it.each([
        [-20, '0'],
        [140, '100'],
        [41.6, '42'],
    ])('%s → %s (ограничение и округление)', async (value, expected) => {
        const fixture = await setup({ value });

        expect(bar(fixture).getAttribute('aria-valuenow')).toBe(expected);
    });

    it('подпись по умолчанию — «Прогресс», ariaLabel её заменяет', async () => {
        const plain = await setup();
        expect(bar(plain).getAttribute('aria-label')).toBe('Прогресс');

        const labelled = await setup({ ariaLabel: 'Прогресс по курсу' });
        expect(bar(labelled).getAttribute('aria-label')).toBe('Прогресс по курсу');
    });

    it('showValue=false прячет процент', async () => {
        const fixture = await setup({ value: 50, showValue: false });

        expect(host(fixture).querySelector('.progress-bar__text')).toBeNull();
    });
});
