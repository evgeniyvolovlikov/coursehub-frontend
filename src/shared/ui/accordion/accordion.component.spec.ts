import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { host, query, settle } from '../../../testing/ui';
import { AccordionComponent } from './accordion.component';

@Component({
    selector: 'app-accordion-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AccordionComponent],
    template: `
        <app-accordion [(isOpen)]="open">
            <span accordion-title>Модуль 02 · Signals</span>
            <p class="body">Уроки 21–34</p>
        </app-accordion>
    `,
})
class AccordionTestHostComponent {
    readonly open = signal(false);
}

/** jsdom не умеет ResizeObserver: компонент следит им за высотой содержимого */
class ResizeObserverStub {
    observe(): void {
        /* no-op */
    }
    disconnect(): void {
        /* no-op */
    }
}

describe('AccordionComponent', () => {
    beforeEach(() => {
        vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    async function setup(): Promise<{
        fixture: ComponentFixture<AccordionTestHostComponent>;
        summary: HTMLButtonElement;
        region: HTMLElement;
    }> {
        const fixture = TestBed.createComponent(AccordionTestHostComponent);
        await settle(fixture);
        return {
            fixture,
            summary: query<HTMLButtonElement>(host(fixture), '.accordion__summary'),
            region: query(host(fixture), '[role="region"]'),
        };
    }

    it('проецирует заголовок в кнопку, содержимое — в регион', async () => {
        const { summary, region } = await setup();

        expect(summary.textContent).toContain('Модуль 02 · Signals');
        expect(region.querySelector('.body')?.textContent).toBe('Уроки 21–34');
    });

    it('закрыт по умолчанию: aria-expanded=false, регион скрыт и inert', async () => {
        const { summary, region } = await setup();

        expect(summary.getAttribute('aria-expanded')).toBe('false');
        expect(region.getAttribute('aria-hidden')).toBe('true');
        expect(region.inert).toBe(true);
    });

    it('клик раскрывает и снова сворачивает; состояние уходит наружу через model', async () => {
        const { fixture, summary, region } = await setup();

        summary.click();
        await settle(fixture);
        expect(summary.getAttribute('aria-expanded')).toBe('true');
        expect(region.inert).toBe(false);
        expect(fixture.componentInstance.open()).toBe(true);

        summary.click();
        await settle(fixture);
        expect(summary.getAttribute('aria-expanded')).toBe('false');
        expect(fixture.componentInstance.open()).toBe(false);
    });

    it('открывается снаружи через [(isOpen)]', async () => {
        const { fixture, summary } = await setup();

        fixture.componentInstance.open.set(true);
        await settle(fixture);

        expect(summary.getAttribute('aria-expanded')).toBe('true');
        expect(query(host(fixture), '.accordion').classList).toContain('is-open');
    });

    it('кнопка связана с регионом через aria-controls / aria-labelledby', async () => {
        const { summary, region } = await setup();

        expect(summary.getAttribute('aria-controls')).toBe(region.id);
        expect(region.getAttribute('aria-labelledby')).toBe(summary.id);
    });
});
