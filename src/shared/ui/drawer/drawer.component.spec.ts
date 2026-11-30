import { ChangeDetectionStrategy, Component, PLATFORM_ID, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { host, keydown, provideTestIcons, query, settle } from '../../../testing/ui';
import type { DrawerCloseBtnPosition, DrawerSide } from './drawer.component';
import { DrawerComponent } from './drawer.component';

@Component({
    selector: 'app-drawer-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DrawerComponent],
    template: `
        <button
            class="opener"
            type="button"
        >
            Открыть
        </button>
        <app-drawer
            [(isOpen)]="open"
            [side]="side()"
            [closeBtnPosition]="position()"
            [showCloseBtn]="showClose()"
            [ariaLabel]="label()"
        >
            <h2 drawer-header>Статьи модуля</h2>
            <a
                class="link"
                href="#gl-08"
                >Гл-08</a
            >
        </app-drawer>
    `,
})
class DrawerTestHostComponent {
    readonly open = signal(false);
    readonly side = signal<DrawerSide>('right');
    readonly position = signal<DrawerCloseBtnPosition>('right');
    readonly showClose = signal(true);
    readonly label = signal<string | null>(null);
}

describe('DrawerComponent', () => {
    let fixture: ComponentFixture<DrawerTestHostComponent>;

    const panel = (): HTMLElement => query(host(fixture), '.drawer-panel');
    const backdrop = (): HTMLButtonElement | null =>
        host(fixture).querySelector<HTMLButtonElement>('.drawer-backdrop');

    async function open(): Promise<void> {
        fixture.componentInstance.open.set(true);
        await settle(fixture);
    }

    beforeEach(async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        fixture = TestBed.createComponent(DrawerTestHostComponent);
        await settle(fixture);
    });

    afterEach(() => {
        fixture.destroy();
        document.body.style.overflow = '';
    });

    it('закрыта: панель inert, фона нет, прокрутка страницы не заблокирована', () => {
        expect(panel().inert).toBe(true);
        expect(panel().classList).not.toContain('drawer-panel--open');
        expect(backdrop()).toBeNull();
        expect(document.body.style.overflow).toBe('');
    });

    it('проецирует заголовок и содержимое; доступное имя по умолчанию — «Панель»', () => {
        expect(query(panel(), '.drawer-panel__header').textContent).toContain('Статьи модуля');
        expect(query(panel(), '.link').textContent).toBe('Гл-08');
        expect(panel().getAttribute('role')).toBe('dialog');
        expect(panel().getAttribute('aria-modal')).toBe('true');
        expect(panel().getAttribute('aria-label')).toBe('Панель');
    });

    it('по умолчанию выезжает справа, side="left" — слева', async () => {
        expect(panel().classList).not.toContain('drawer-panel--left');

        fixture.componentInstance.side.set('left');
        await settle(fixture);

        expect(panel().classList).toContain('drawer-panel--left');
    });

    it('ariaLabel заменяет подпись по умолчанию', async () => {
        fixture.componentInstance.label.set('Справочник статей');
        await settle(fixture);

        expect(panel().getAttribute('aria-label')).toBe('Справочник статей');
    });

    it('открыта: класс open, фон, блокировка прокрутки страницы', async () => {
        await open();

        expect(panel().inert).toBe(false);
        expect(panel().classList).toContain('drawer-panel--open');
        expect(backdrop()).not.toBeNull();
        expect(document.body.style.overflow).toBe('hidden');
    });

    it('Escape закрывает и снимает блокировку прокрутки', async () => {
        await open();

        keydown(document, 'Escape');
        await settle(fixture);

        expect(fixture.componentInstance.open()).toBe(false);
        expect(document.body.style.overflow).toBe('');
    });

    it('клик по фону и по крестику закрывают панель', async () => {
        await open();
        backdrop()?.click();
        await settle(fixture);
        expect(fixture.componentInstance.open()).toBe(false);

        await open();
        query<HTMLButtonElement>(panel(), '.drawer-panel__close').click();
        await settle(fixture);
        expect(fixture.componentInstance.open()).toBe(false);
    });

    it('крестик слева/справа и без крестика', async () => {
        const close = (): HTMLElement | null => panel().querySelector('.drawer-panel__close');

        expect(close()?.classList).toContain('drawer-panel__close--right');
        expect(close()?.getAttribute('aria-label')).toBe('Закрыть панель');

        fixture.componentInstance.position.set('left');
        await settle(fixture);
        expect(close()?.classList).toContain('drawer-panel__close--left');

        fixture.componentInstance.showClose.set(false);
        await settle(fixture);
        expect(close()).toBeNull();
    });

    it('при закрытии фокус возвращается туда, где был до открытия', async () => {
        const opener = query<HTMLButtonElement>(host(fixture), '.opener');
        opener.focus();

        await open();
        keydown(document, 'Escape');
        await settle(fixture);

        expect(document.activeElement).toBe(opener);
    });
});

describe('DrawerComponent на сервере', () => {
    afterEach(() => {
        document.body.style.overflow = '';
    });

    it('открытая при рендере панель не ставит фокус (нет DOM-фокуса и requestAnimationFrame)', async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        // Сервер — только для самой панели: иконки и хост остаются браузерными
        TestBed.overrideComponent(DrawerComponent, {
            add: { providers: [{ provide: PLATFORM_ID, useValue: 'server' }] },
        });
        const fixture = TestBed.createComponent(DrawerTestHostComponent);
        fixture.componentInstance.showClose.set(false);
        fixture.componentInstance.open.set(true);

        await settle(fixture);

        const panel = query(host(fixture), '.drawer-panel');
        expect(panel.classList).toContain('drawer-panel--open');
        expect(panel.contains(document.activeElement)).toBe(false);
        fixture.destroy();
    });
});
