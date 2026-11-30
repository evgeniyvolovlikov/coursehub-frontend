import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { beforeEach, describe, expect, it } from 'vitest';

import { blur, host, provideTestIcons, query, settle, text, typeInto } from '../../../testing/ui';
import { InputComponent } from './input.component';

type InputType = 'text' | 'password' | 'email' | 'number';

@Component({
    selector: 'app-input-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [InputComponent, ReactiveFormsModule],
    template: `
        <app-input
            [formControl]="control"
            [type]="type()"
            label="Имя пользователя"
            placeholder="ivan_petrov"
            [errorMessage]="errorMessage()"
            [readonly]="readonly()"
            id="username"
        />
    `,
})
class InputTestHostComponent {
    readonly control = new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(5)],
    });
    readonly type = signal<InputType>('text');
    readonly errorMessage = signal('');
    readonly readonly = signal(false);
}

describe('InputComponent', () => {
    let fixture: ComponentFixture<InputTestHostComponent>;

    const field = (): HTMLInputElement => query<HTMLInputElement>(host(fixture), 'input');
    const error = (): HTMLElement | null => host(fixture).querySelector('#username-error');

    beforeEach(async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        fixture = TestBed.createComponent(InputTestHostComponent);
        await settle(fixture);
    });

    it('label связан с полем; placeholder; звёздочка у обязательного поля', () => {
        const label = query<HTMLLabelElement>(host(fixture), 'label');

        expect(label.htmlFor).toBe('username');
        expect(field().id).toBe('username');
        expect(field().placeholder).toBe('ivan_petrov');
        expect(label.querySelector('.app-input__required-mark')).not.toBeNull();
        expect(field().getAttribute('aria-required')).toBe('true');
    });

    it('ввод пишет значение в контрол', async () => {
        typeInto(field(), 'ivan');
        await settle(fixture);

        expect(fixture.componentInstance.control.value).toBe('ivan');
    });

    it('значение контрола отражается в поле', async () => {
        fixture.componentInstance.control.setValue('anna');
        await settle(fixture);

        expect(field().value).toBe('anna');
    });

    it('до ухода фокуса ошибки не видно, после — текст из словаря и aria-invalid', async () => {
        expect(error()).toBeNull();
        expect(field().getAttribute('aria-invalid')).toBeNull();

        blur(field());
        await settle(fixture);

        expect(text(error())).toBe('Поле обязательно для заполнения');
        expect(field().getAttribute('aria-invalid')).toBe('true');
        expect(field().getAttribute('aria-describedby')).toBe('username-error');
    });

    it('maxlength: текст с длиной из валидатора (ICU-плюрализация)', async () => {
        typeInto(field(), 'слишком длинно');
        blur(field());
        await settle(fixture);

        expect(text(error())).toBe('Максимальная длина — 5 символов');
    });

    it('markAllAsTouched при сабмите формы показывает ошибку без blur', async () => {
        fixture.componentInstance.control.markAllAsTouched();
        await settle(fixture);

        expect(text(error())).toBe('Поле обязательно для заполнения');
    });

    it('errorMessage снаружи показывается сразу и перекрывает ошибку валидатора', async () => {
        fixture.componentInstance.errorMessage.set('Это имя уже занято');
        await settle(fixture);

        expect(text(error())).toBe('Это имя уже занято');
        expect(field().getAttribute('aria-invalid')).toBe('true');
    });

    it('control.disable() блокирует поле', async () => {
        fixture.componentInstance.control.disable();
        await settle(fixture);

        expect(field().disabled).toBe(true);
    });

    it('readonly', async () => {
        fixture.componentInstance.readonly.set(true);
        await settle(fixture);

        expect(field().readOnly).toBe(true);
    });

    describe('пароль', () => {
        beforeEach(async () => {
            fixture.componentInstance.type.set('password');
            await settle(fixture);
        });

        it('скрыт по умолчанию, кнопка показывает и снова скрывает', async () => {
            const toggle = query<HTMLButtonElement>(host(fixture), '.app-input__toggle-password');

            expect(field().type).toBe('password');
            expect(toggle.getAttribute('aria-pressed')).toBe('false');
            expect(toggle.getAttribute('aria-label')).toBe('Показать пароль');

            toggle.click();
            await settle(fixture);
            expect(field().type).toBe('text');
            expect(toggle.getAttribute('aria-pressed')).toBe('true');
            expect(toggle.getAttribute('aria-label')).toBe('Скрыть пароль');

            toggle.click();
            await settle(fixture);
            expect(field().type).toBe('password');
        });

        it('у обычного поля кнопки нет', async () => {
            fixture.componentInstance.type.set('email');
            await settle(fixture);

            expect(host(fixture).querySelector('.app-input__toggle-password')).toBeNull();
            expect(field().type).toBe('email');
        });
    });
});
