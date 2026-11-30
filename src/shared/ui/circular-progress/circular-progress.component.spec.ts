import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, query, queryAll, settle, text } from '../../../testing/ui';
import { CircularProgressComponent } from './circular-progress.component';

describe('CircularProgressComponent', () => {
    async function setup(
        inputs: Record<string, unknown> = {},
    ): Promise<ComponentFixture<CircularProgressComponent>> {
        const fixture = TestBed.createComponent(CircularProgressComponent);
        for (const [name, value] of Object.entries(inputs)) {
            fixture.componentRef.setInput(name, value);
        }
        await settle(fixture);
        return fixture;
    }

    it('role="progressbar" с aria-valuenow и подписью в процентах', async () => {
        const fixture = await setup({ value: 42 });
        const bar = query(host(fixture), '[role="progressbar"]');

        expect(bar.getAttribute('aria-valuenow')).toBe('42');
        expect(bar.getAttribute('aria-valuemin')).toBe('0');
        expect(bar.getAttribute('aria-valuemax')).toBe('100');
        expect(text(query(host(fixture), '.circular-progress__value'))).toBe('42%');
    });

    it.each([
        [-10, '0'],
        [140, '100'],
    ])('значение %s ограничивается до %s', async (value, expected) => {
        const fixture = await setup({ value });

        expect(query(host(fixture), '[role="progressbar"]').getAttribute('aria-valuenow')).toBe(
            expected,
        );
    });

    it('геометрия: радиус и длина окружности считаются от размера и толщины', async () => {
        const fixture = await setup({ value: 50, size: 100, strokeWidth: 10 });
        const [, indicator] = queryAll<SVGCircleElement>(host(fixture), 'circle');
        const radius = 45;
        const circumference = 2 * Math.PI * radius;

        expect(indicator?.getAttribute('r')).toBe(String(radius));
        expect(Number(indicator?.getAttribute('stroke-dasharray'))).toBeCloseTo(circumference);
        // 50% — смещение на половину окружности
        expect(Number(indicator?.getAttribute('stroke-dashoffset'))).toBeCloseTo(circumference / 2);
        expect(query(host(fixture), 'svg').getAttribute('viewBox')).toBe('0 0 100 100');
    });

    it('100% — смещение 0 (кольцо заполнено)', async () => {
        const fixture = await setup({ value: 100 });
        const [, indicator] = queryAll<SVGCircleElement>(host(fixture), 'circle');

        expect(Number(indicator?.getAttribute('stroke-dashoffset'))).toBeCloseTo(0);
    });

    it('showLabel=false прячет подпись', async () => {
        const fixture = await setup({ value: 10, showLabel: false });

        expect(host(fixture).querySelector('.circular-progress__label')).toBeNull();
    });
});
