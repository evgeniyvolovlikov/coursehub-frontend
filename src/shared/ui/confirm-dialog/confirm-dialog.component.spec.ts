import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
    host,
    keydown,
    provideTestIcons,
    query,
    queryAll,
    settle,
    text,
} from '../../../testing/ui';
import { ConfirmService } from '../../services/confirm.service';
import { ConfirmDialogComponent } from './confirm-dialog.component';

describe('ConfirmDialogComponent', () => {
    let fixture: ComponentFixture<ConfirmDialogComponent>;
    let service: ConfirmService;

    beforeEach(async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        service = TestBed.inject(ConfirmService);
        fixture = TestBed.createComponent(ConfirmDialogComponent);
        await settle(fixture);
    });

    afterEach(() => {
        fixture.destroy();
    });

    /** Кнопки действий: [Отмена, Подтвердить] (крестик модалки — отдельно) */
    const actions = (): HTMLButtonElement[] =>
        queryAll<HTMLButtonElement>(host(fixture), '.confirm-dialog__actions button');

    it('без запроса диалога нет', () => {
        expect(host(fixture).querySelector('[role="dialog"]')).toBeNull();
    });

    it('показывает заголовок, текст и подписи кнопок по умолчанию', async () => {
        void service.confirm({ title: 'Закрыть обращение?', message: 'Ответить будет нельзя.' });
        await settle(fixture);

        const dialog = query(host(fixture), '[role="dialog"]');
        expect(dialog.getAttribute('aria-label')).toBe('Закрыть обращение?');
        expect(text(query(dialog, '.confirm-dialog__title'))).toBe('Закрыть обращение?');
        expect(text(query(dialog, '.confirm-dialog__message'))).toBe('Ответить будет нельзя.');
        expect(actions().map((button) => text(button))).toEqual(['Отмена', 'Подтвердить']);
    });

    it('свои подписи и tone="danger" — красная кнопка подтверждения', async () => {
        void service.confirm({
            title: 'Удалить аккаунт?',
            message: 'Это необратимо.',
            confirmLabel: 'Да, удалить',
            cancelLabel: 'Оставить',
            tone: 'danger',
        });
        await settle(fixture);

        const [cancel, confirm] = actions();
        expect(text(cancel ?? null)).toBe('Оставить');
        expect(text(confirm ?? null)).toBe('Да, удалить');
        expect(confirm?.classList).toContain('app-button--color-error');
    });

    it('«Подтвердить» — промис true, диалог закрывается', async () => {
        const answer = service.confirm({ title: 'Т', message: 'М' });
        await settle(fixture);

        actions()[1]?.click();
        await settle(fixture);

        await expect(answer).resolves.toBe(true);
        expect(host(fixture).querySelector('[role="dialog"]')).toBeNull();
    });

    it('«Отмена» — промис false', async () => {
        const answer = service.confirm({ title: 'Т', message: 'М' });
        await settle(fixture);

        actions()[0]?.click();

        await expect(answer).resolves.toBe(false);
    });

    it('Esc и крестик закрывают диалог как отказ', async () => {
        const first = service.confirm({ title: 'Т', message: 'М' });
        await settle(fixture);
        keydown(window, 'Escape');
        await expect(first).resolves.toBe(false);
        // Даём диалогу отрисовать закрытие: иначе привязка [isOpen] увидит true → true
        // без промежуточного false, и модалка (её model уже false) не откроется снова
        await settle(fixture);

        const second = service.confirm({ title: 'Т', message: 'М' });
        await settle(fixture);
        query<HTMLButtonElement>(host(fixture), '.modal-panel__close').click();
        await expect(second).resolves.toBe(false);
    });

    it('новый запрос вытесняет предыдущий: тот получает false', async () => {
        const first = service.confirm({ title: 'Первый', message: 'М' });
        void service.confirm({ title: 'Второй', message: 'М' });
        await settle(fixture);

        await expect(first).resolves.toBe(false);
        expect(text(query(host(fixture), '.confirm-dialog__title'))).toBe('Второй');
    });
});
