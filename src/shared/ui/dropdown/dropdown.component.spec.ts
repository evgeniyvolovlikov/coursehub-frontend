import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { host, keydown, query, queryAll, settle, text } from '../../../testing/ui';
import { DropdownComponent } from './dropdown.component';

@Component({
    selector: 'app-dropdown-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DropdownComponent],
    template: `
        <button
            class="outside"
            type="button"
        >
            Снаружи
        </button>
        <app-dropdown
            [align]="align()"
            [triggerOnHover]="hover()"
            [ariaLabel]="label()"
        >
            <span dropdownTrigger>Аккаунт</span>
            <div
                dropdownContent
                role="none"
            >
                <button
                    type="button"
                    role="menuitemradio"
                    aria-checked="false"
                >
                    Русский
                </button>
                <button
                    type="button"
                    role="menuitemradio"
                    aria-checked="true"
                >
                    English
                </button>
            </div>
        </app-dropdown>
    `,
})
class DropdownTestHostComponent {
    readonly align = signal<'start' | 'end'>('end');
    readonly hover = signal(false);
    readonly label = signal<string | null>(null);
}

/**
 * jsdom не умеет Web Animations. Заглушка сразу «доигрывает» анимацию: onfinish
 * вызывается в микрозадаче — как после окончания закрытия в браузере.
 */
function stubAnimate(): void {
    vi.spyOn(Element.prototype, 'animate').mockImplementation(() => {
        const animation = {} as Animation;
        Object.defineProperty(animation, 'onfinish', {
            set: (handler: (() => void) | null) => queueMicrotask(() => handler?.()),
        });
        return animation;
    });
}

describe('DropdownComponent', () => {
    let fixture: ComponentFixture<DropdownTestHostComponent>;

    const trigger = (): HTMLElement => query(host(fixture), '.dropdown__trigger');
    const menu = (): HTMLElement | null => host(fixture).querySelector('[role="menu"]');

    /** Открытие: рендер панели, затем requestAnimationFrame с анимацией и фокусом */
    async function openByClick(): Promise<void> {
        trigger().click();
        await settle(fixture);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        await settle(fixture);
    }

    beforeEach(async () => {
        // До первого вызова animate: в jsdom метода нет, spyOn нужен существующий
        Element.prototype.animate ??= (() => ({})) as unknown as Element['animate'];
        stubAnimate();
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
        fixture = TestBed.createComponent(DropdownTestHostComponent);
        await settle(fixture);
    });

    afterEach(() => {
        fixture.destroy();
    });

    it('закрыт: панели нет, триггер — кнопка с aria-haspopup и aria-expanded=false', () => {
        expect(menu()).toBeNull();
        expect(trigger().getAttribute('role')).toBe('button');
        expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
        expect(trigger().getAttribute('aria-controls')).toBeNull();
    });

    it('клик открывает меню, связанное с триггером через aria-controls', async () => {
        await openByClick();

        expect(trigger().getAttribute('aria-expanded')).toBe('true');
        expect(menu()?.id).toBe(trigger().getAttribute('aria-controls'));
        expect(menu()?.getAttribute('aria-label')).toBe('Меню');
        expect(queryAll(menu() ?? document, '[role="menuitemradio"]')).toHaveLength(2);
    });

    it('при открытии фокус — на отмеченный пункт', async () => {
        await openByClick();

        expect(text(document.activeElement)).toBe('English');
    });

    it('Enter и Space на триггере тоже открывают', async () => {
        keydown(trigger(), 'Enter');
        await settle(fixture);
        expect(trigger().getAttribute('aria-expanded')).toBe('true');

        trigger().click();
        await settle(fixture);
        const space = keydown(trigger(), ' ');
        await settle(fixture);
        expect(space.defaultPrevented).toBe(true);
        expect(trigger().getAttribute('aria-expanded')).toBe('true');
    });

    it('Escape закрывает, панель уходит после анимации, фокус — на триггер', async () => {
        await openByClick();

        keydown(document, 'Escape');
        await settle(fixture);

        expect(trigger().getAttribute('aria-expanded')).toBe('false');
        expect(menu()).toBeNull();
        expect(document.activeElement).toBe(trigger());
    });

    it('клик снаружи закрывает, клик внутри — нет', async () => {
        await openByClick();

        query<HTMLButtonElement>(menu() ?? document, 'button').click();
        await settle(fixture);
        expect(trigger().getAttribute('aria-expanded')).toBe('true');

        query<HTMLButtonElement>(host(fixture), '.outside').click();
        await settle(fixture);
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('переход по роуту закрывает меню', async () => {
        await openByClick();

        await TestBed.inject(Router).navigateByUrl('/');
        await settle(fixture);

        expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('triggerOnHover: открытие наведением, клик не переключает', async () => {
        fixture.componentInstance.hover.set(true);
        await settle(fixture);
        const root = query(host(fixture), '.dropdown');

        trigger().click();
        await settle(fixture);
        expect(trigger().getAttribute('aria-expanded')).toBe('false');

        root.dispatchEvent(new MouseEvent('mouseenter'));
        await settle(fixture);
        expect(trigger().getAttribute('aria-expanded')).toBe('true');

        root.dispatchEvent(new MouseEvent('mouseleave'));
        await settle(fixture);
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('align и ariaLabel — на панели', async () => {
        fixture.componentInstance.align.set('start');
        fixture.componentInstance.label.set('Язык');
        await settle(fixture);
        await openByClick();

        expect(menu()?.classList).toContain('align-start');
        expect(menu()?.getAttribute('aria-label')).toBe('Язык');
    });
});
