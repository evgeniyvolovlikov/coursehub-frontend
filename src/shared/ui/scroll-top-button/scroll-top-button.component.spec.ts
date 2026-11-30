import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { host, provideTestIcons, query, settle } from '../../../testing/ui';
import { ScrollTopButtonComponent } from './scroll-top-button.component';

@Component({
    selector: 'app-scroll-top-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ScrollTopButtonComponent],
    template: `
        <h1 id="lesson-top">Урок 28</h1>
        <app-scroll-top-button
            label="Наверх"
            [threshold]="threshold()"
            [focusTargetId]="target()"
        />
    `,
})
class ScrollTopTestHostComponent {
    readonly threshold = signal<number | null>(200);
    readonly target = signal<string | null>('lesson-top');
}

/**
 * Окно, с которым работает компонент (DOCUMENT.defaultView). В jsdom прокрутки нет:
 * scrollY задаём вручную и шлём событие scroll.
 */
const win = document.defaultView as Window;

function scrollWindowTo(y: number): void {
    Object.defineProperty(win, 'scrollY', { value: y, configurable: true });
    win.dispatchEvent(new Event('scroll'));
}

describe('ScrollTopButtonComponent', () => {
    let fixture: ComponentFixture<ScrollTopTestHostComponent>;

    const button = (): HTMLButtonElement => query<HTMLButtonElement>(host(fixture), 'button');
    const component = (): HTMLElement => query(host(fixture), 'app-scroll-top-button');

    beforeEach(async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        vi.spyOn(win, 'scrollTo').mockImplementation(() => undefined);
        scrollWindowTo(0);
        fixture = TestBed.createComponent(ScrollTopTestHostComponent);
        await settle(fixture);
    });

    afterEach(() => {
        fixture.destroy();
        scrollWindowTo(0);
    });

    it('подпись — в aria-label и title', () => {
        expect(button().getAttribute('aria-label')).toBe('Наверх');
        expect(button().title).toBe('Наверх');
    });

    it('скрыта вверху страницы, появляется после прокрутки дальше threshold', async () => {
        expect(component().classList).not.toContain('is-visible');

        scrollWindowTo(150);
        await settle(fixture);
        expect(component().classList).not.toContain('is-visible');

        scrollWindowTo(250);
        await settle(fixture);
        expect(component().classList).toContain('is-visible');

        scrollWindowTo(0);
        await settle(fixture);
        expect(component().classList).not.toContain('is-visible');
    });

    it('без threshold порог — высота окна', async () => {
        fixture.componentInstance.threshold.set(null);
        await settle(fixture);

        scrollWindowTo(win.innerHeight - 1);
        await settle(fixture);
        expect(component().classList).not.toContain('is-visible');

        scrollWindowTo(win.innerHeight + 1);
        await settle(fixture);
        expect(component().classList).toContain('is-visible');
    });

    it('клик прокручивает наверх плавно и переводит фокус на цель', () => {
        const heading = query(host(fixture), '#lesson-top');

        button().click();

        expect(win.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
        // Заголовок не фокусируем по Tab, но программно — да
        expect(heading.getAttribute('tabindex')).toBe('-1');
        expect(document.activeElement).toBe(heading);
    });

    it('prefers-reduced-motion — прокрутка без анимации', () => {
        const original = win.matchMedia;
        // В jsdom matchMedia нет — компонент вызывает его через ?.
        win.matchMedia = vi.fn(() => ({ matches: true }) as MediaQueryList);
        try {
            button().click();

            expect(win.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
        } finally {
            win.matchMedia = original;
        }
    });

    it('нет цели фокуса — только прокрутка', async () => {
        fixture.componentInstance.target.set(null);
        await settle(fixture);

        button().click();

        expect(win.scrollTo).toHaveBeenCalled();
        expect(document.activeElement).not.toBe(query(host(fixture), '#lesson-top'));
    });
});
