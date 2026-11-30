import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { beforeEach, describe, expect, it } from 'vitest';

import { blur, host, query, settle, text, typeInto } from '../../../testing/ui';
import { TextareaComponent } from './textarea.component';

@Component({
    selector: 'app-textarea-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TextareaComponent, ReactiveFormsModule],
    template: `
        <app-textarea
            [formControl]="control"
            label="Сообщение"
            placeholder="Расскажите подробнее…"
            [rows]="rows()"
            [monospace]="monospace()"
            [errorMessage]="errorMessage()"
            id="message"
        />
    `,
})
class TextareaTestHostComponent {
    readonly control = new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(10)],
    });
    readonly rows = signal(6);
    readonly monospace = signal(false);
    readonly errorMessage = signal('');
}

describe('TextareaComponent', () => {
    let fixture: ComponentFixture<TextareaTestHostComponent>;

    const field = (): HTMLTextAreaElement => query<HTMLTextAreaElement>(host(fixture), 'textarea');
    const error = (): HTMLElement | null => host(fixture).querySelector('#message-error');

    beforeEach(async () => {
        fixture = TestBed.createComponent(TextareaTestHostComponent);
        await settle(fixture);
    });

    it('label, placeholder, rows и отметка обязательного поля', () => {
        expect(query<HTMLLabelElement>(host(fixture), 'label').htmlFor).toBe('message');
        expect(field().id).toBe('message');
        expect(field().placeholder).toBe('Расскажите подробнее…');
        expect(field().rows).toBe(6);
        expect(field().getAttribute('aria-required')).toBe('true');
        expect(host(fixture).querySelector('.app-textarea__required-mark')).not.toBeNull();
    });

    it('ввод пишет в контрол, значение контрола — в поле', async () => {
        typeInto(field(), 'Привет');
        await settle(fixture);
        expect(fixture.componentInstance.control.value).toBe('Привет');

        fixture.componentInstance.control.setValue('Снаружи');
        await settle(fixture);
        expect(field().value).toBe('Снаружи');
    });

    it('ошибка required — только после ухода фокуса', async () => {
        expect(error()).toBeNull();

        blur(field());
        await settle(fixture);

        expect(text(error())).toBe('Поле обязательно для заполнения');
        expect(field().getAttribute('aria-invalid')).toBe('true');
        expect(field().getAttribute('aria-describedby')).toBe('message-error');
    });

    it('maxlength — длина из валидатора', async () => {
        typeInto(field(), 'Слишком длинный текст');
        blur(field());
        await settle(fixture);

        expect(text(error())).toBe('Максимальная длина — 10 символов');
    });

    it('errorMessage снаружи перекрывает ошибку валидатора', async () => {
        fixture.componentInstance.errorMessage.set('Сервер отклонил текст');
        await settle(fixture);

        expect(text(error())).toBe('Сервер отклонил текст');
    });

    it('monospace — класс поля для кода', async () => {
        fixture.componentInstance.monospace.set(true);
        await settle(fixture);

        expect(field().classList).toContain('app-textarea__field--monospace');
    });

    it('control.disable() блокирует поле', async () => {
        fixture.componentInstance.control.disable();
        await settle(fixture);

        expect(field().disabled).toBe(true);
    });
});
