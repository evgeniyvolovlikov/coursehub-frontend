import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { host, keydown, provideTestIcons, query, settle } from '../../../testing/ui';
import type { ModalSize } from './modal.component';
import { ModalComponent } from './modal.component';

@Component({
    selector: 'app-modal-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ModalComponent],
    template: `
        <button
            class="opener"
            type="button"
        >
            Открыть
        </button>
        <app-modal
            [(isOpen)]="open"
            [size]="size()"
            [ariaLabel]="label()"
            [closeOnBackdropClick]="closeOnBackdrop()"
        >
            <h2>Оцените курс</h2>
            <button
                class="first"
                type="button"
            >
                Позже
            </button>
            <button
                class="last"
                type="button"
            >
                Оставить отзыв
            </button>
        </app-modal>
        <app-modal
            [(isOpen)]="nestedOpen"
            ariaLabel="Вложенная"
        >
            <p>Вложенная модалка</p>
        </app-modal>
    `,
})
class ModalTestHostComponent {
    readonly open = signal(false);
    readonly nestedOpen = signal(false);
    readonly size = signal<ModalSize>('m');
    readonly label = signal<string | null>(null);
    readonly closeOnBackdrop = signal(true);
}

describe('ModalComponent', () => {
    let fixture: ComponentFixture<ModalTestHostComponent>;

    const dialog = (): HTMLElement | null => host(fixture).querySelector('[role="dialog"]');
    const panel = (): HTMLElement => query(host(fixture), '.modal-panel');

    async function open(): Promise<void> {
        fixture.componentInstance.open.set(true);
        await settle(fixture);
    }

    beforeEach(async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        fixture = TestBed.createComponent(ModalTestHostComponent);
        await settle(fixture);
    });

    afterEach(() => {
        fixture.destroy();
        document.body.style.overflow = '';
    });

    it('закрыта — ничего не рендерит', () => {
        expect(dialog()).toBeNull();
        expect(host(fixture).querySelector('.modal-backdrop')).toBeNull();
    });

    it('открыта: диалог с aria-modal, подпись по умолчанию «Диалог», содержимое, крестик', async () => {
        await open();

        expect(dialog()?.getAttribute('aria-modal')).toBe('true');
        expect(dialog()?.getAttribute('aria-label')).toBe('Диалог');
        expect(panel().textContent).toContain('Оцените курс');
        expect(query(panel(), '.modal-panel__close').getAttribute('aria-label')).toBe(
            'Закрыть модальное окно',
        );
    });

    it('ariaLabel и size', async () => {
        fixture.componentInstance.label.set('Отзыв о курсе');
        fixture.componentInstance.size.set('xs');
        await open();

        expect(dialog()?.getAttribute('aria-label')).toBe('Отзыв о курсе');
        expect(panel().className).toBe('modal-panel modal-panel--size-xs');
    });

    it('блокирует прокрутку страницы и снимает блокировку при закрытии', async () => {
        await open();
        expect(document.body.style.overflow).toBe('hidden');

        fixture.componentInstance.open.set(false);
        await settle(fixture);
        expect(document.body.style.overflow).toBe('');
    });

    it('фокус уходит внутрь панели при открытии', async () => {
        await open();

        expect(panel().contains(document.activeElement)).toBe(true);
    });

    it('крестик, Escape и клик по фону закрывают; состояние уходит наружу', async () => {
        await open();
        query<HTMLButtonElement>(panel(), '.modal-panel__close').click();
        await settle(fixture);
        expect(fixture.componentInstance.open()).toBe(false);

        await open();
        keydown(window, 'Escape');
        await settle(fixture);
        expect(fixture.componentInstance.open()).toBe(false);

        await open();
        query<HTMLButtonElement>(host(fixture), '.modal-backdrop').click();
        await settle(fixture);
        expect(fixture.componentInstance.open()).toBe(false);
    });

    it('closeOnBackdropClick=false — клик по фону не закрывает', async () => {
        fixture.componentInstance.closeOnBackdrop.set(false);
        await open();

        query<HTMLButtonElement>(host(fixture), '.modal-backdrop').click();
        await settle(fixture);

        expect(fixture.componentInstance.open()).toBe(true);
    });

    it('Escape закрывает только верхнюю модалку', async () => {
        await open();
        fixture.componentInstance.nestedOpen.set(true);
        await settle(fixture);

        keydown(window, 'Escape');
        await settle(fixture);

        expect(fixture.componentInstance.nestedOpen()).toBe(false);
        expect(fixture.componentInstance.open()).toBe(true);
    });

    it('после закрытия фокус возвращается на элемент, открывший модалку', async () => {
        const opener = query<HTMLButtonElement>(host(fixture), '.opener');
        opener.focus();

        await open();
        keydown(window, 'Escape');
        await settle(fixture);

        expect(document.activeElement).toBe(opener);
    });
});
