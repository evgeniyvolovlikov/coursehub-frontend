import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, query, settle } from '../../../testing/ui';
import { ButtonComponent } from './button.component';

@Component({
    selector: 'app-button-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ButtonComponent],
    template: `
        <button
            app-button
            [variant]="'outline'"
            color="primary"
            size="l"
            [type]="type()"
            [disabled]="disabled()"
            [loading]="loading()"
            [fullWidth]="fullWidth()"
            (click)="clicks.set(clicks() + 1)"
        >
            Сохранить
        </button>
        <a
            app-button
            href="#next"
            [disabled]="disabled()"
            (click)="linkClicks.set(linkClicks() + 1)"
        >
            Дальше
        </a>
    `,
})
class ButtonTestHostComponent {
    readonly type = signal<'button' | 'submit' | 'reset'>('button');
    readonly disabled = signal(false);
    readonly loading = signal(false);
    readonly fullWidth = signal(false);
    readonly clicks = signal(0);
    readonly linkClicks = signal(0);
}

describe('ButtonComponent', () => {
    async function setup(): Promise<{
        fixture: ComponentFixture<ButtonTestHostComponent>;
        button: HTMLButtonElement;
        link: HTMLAnchorElement;
    }> {
        const fixture = TestBed.createComponent(ButtonTestHostComponent);
        await settle(fixture);
        return {
            fixture,
            button: query<HTMLButtonElement>(host(fixture), 'button'),
            link: query<HTMLAnchorElement>(host(fixture), 'a'),
        };
    }

    it('классы варианта, цвета и размера; type="button" по умолчанию', async () => {
        const { button } = await setup();

        expect(button.classList).toContain('app-button--variant-outline');
        expect(button.classList).toContain('app-button--color-primary');
        expect(button.classList).toContain('app-button--size-l');
        expect(button.getAttribute('type')).toBe('button');
        expect(button.textContent?.trim()).toBe('Сохранить');
    });

    it('type пробрасывается (submit в формах)', async () => {
        const { fixture, button } = await setup();

        fixture.componentInstance.type.set('submit');
        await settle(fixture);

        expect(button.getAttribute('type')).toBe('submit');
    });

    it('у ссылки нет атрибута type', async () => {
        const { link } = await setup();

        expect(link.hasAttribute('type')).toBe(false);
    });

    it('disabled: атрибут disabled и класс, клик не доходит до обработчика', async () => {
        const { fixture, button } = await setup();

        fixture.componentInstance.disabled.set(true);
        await settle(fixture);
        button.click();

        expect(button.disabled).toBe(true);
        expect(button.classList).toContain('app-button--disabled');
        expect(fixture.componentInstance.clicks()).toBe(0);
    });

    it('loading блокирует кнопку и показывает спиннер, текст остаётся в DOM', async () => {
        const { fixture, button } = await setup();

        fixture.componentInstance.loading.set(true);
        await settle(fixture);

        expect(button.disabled).toBe(true);
        expect(button.querySelector('.app-button__loader')).not.toBeNull();
        expect(query(button, '.app-button__content').classList).toContain(
            'app-button__content--hidden',
        );
    });

    it('активная кнопка обрабатывает клик', async () => {
        const { fixture, button } = await setup();

        button.click();

        expect(fixture.componentInstance.clicks()).toBe(1);
    });

    it('заблокированная ссылка: aria-disabled, вне табуляции, клик и переход гасятся', async () => {
        const { fixture, link } = await setup();

        fixture.componentInstance.disabled.set(true);
        await settle(fixture);
        const event = new MouseEvent('click', { bubbles: true, cancelable: true });
        link.dispatchEvent(event);

        expect(link.getAttribute('aria-disabled')).toBe('true');
        expect(link.getAttribute('tabindex')).toBe('-1');
        expect(link.hasAttribute('disabled')).toBe(false);
        expect(event.defaultPrevented).toBe(true);
        expect(fixture.componentInstance.linkClicks()).toBe(0);
    });

    it('fullWidth — класс на всю ширину', async () => {
        const { fixture, button } = await setup();

        fixture.componentInstance.fullWidth.set(true);
        await settle(fixture);

        expect(button.classList).toContain('app-button--full-width');
    });
});
