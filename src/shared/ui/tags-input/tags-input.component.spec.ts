import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { beforeEach, describe, expect, it } from 'vitest';

import { blur, host, keydown, query, queryAll, settle, text } from '../../../testing/ui';
import { TagsInputComponent } from './tags-input.component';

@Component({
    selector: 'app-tags-input-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TagsInputComponent, ReactiveFormsModule],
    template: `
        <app-tags-input
            [formControl]="control"
            label="Теги"
            placeholder="Введите тег"
            [errorMessage]="errorMessage()"
            id="tags"
        />
    `,
})
class TagsInputTestHostComponent {
    readonly control = new FormControl<string[]>(['signals'], {
        nonNullable: true,
        validators: [Validators.required],
    });
    readonly errorMessage = signal('');
}

describe('TagsInputComponent', () => {
    let fixture: ComponentFixture<TagsInputTestHostComponent>;

    const field = (): HTMLInputElement =>
        query<HTMLInputElement>(host(fixture), '.app-tags-input__field');
    const tags = (): string[] =>
        queryAll(host(fixture), '.app-tags-input__tag-text').map((element) => text(element));
    const control = (): FormControl<string[]> => fixture.componentInstance.control;

    /** Набрать текст и подтвердить Enter */
    async function add(value: string): Promise<void> {
        field().value = value;
        keydown(field(), 'Enter');
        await settle(fixture);
    }

    beforeEach(async () => {
        fixture = TestBed.createComponent(TagsInputTestHostComponent);
        await settle(fixture);
    });

    it('показывает теги из контрола', () => {
        expect(tags()).toEqual(['signals']);
    });

    it('Enter добавляет тег (обрезая пробелы) и очищает поле', async () => {
        await add('  rxjs  ');

        expect(tags()).toEqual(['signals', 'rxjs']);
        expect(control().value).toEqual(['signals', 'rxjs']);
        expect(field().value).toBe('');
    });

    it('Enter не отправляет форму', () => {
        field().value = 'forms';
        const event = keydown(field(), 'Enter');

        expect(event.defaultPrevented).toBe(true);
    });

    it('дубли и пустые строки не добавляются', async () => {
        await add('signals');
        await add('   ');

        expect(control().value).toEqual(['signals']);
    });

    it('уход фокуса тоже добавляет набранный тег', async () => {
        field().value = 'angular';
        blur(field());
        await settle(fixture);

        expect(control().value).toEqual(['signals', 'angular']);
    });

    it('× удаляет тег; у кнопки переведённая подпись с именем тега', async () => {
        await add('rxjs');
        const remove = queryAll<HTMLButtonElement>(host(fixture), '.app-tags-input__remove');

        expect(remove[0]?.getAttribute('aria-label')).toBe('Удалить тег signals');

        remove[0]?.click();
        await settle(fixture);
        expect(control().value).toEqual(['rxjs']);
    });

    it('Backspace на пустом поле удаляет последний тег, на непустом — нет', async () => {
        await add('rxjs');

        field().value = 'x';
        keydown(field(), 'Backspace');
        await settle(fixture);
        expect(control().value).toEqual(['signals', 'rxjs']);

        field().value = '';
        keydown(field(), 'Backspace');
        await settle(fixture);
        expect(control().value).toEqual(['signals']);
    });

    it('удалили все теги — «Добавьте хотя бы один тег»', async () => {
        keydown(field(), 'Backspace');
        await settle(fixture);

        expect(text(host(fixture).querySelector('#tags-error'))).toBe('Добавьте хотя бы один тег');
        expect(field().getAttribute('aria-invalid')).toBe('true');
    });

    it('placeholder виден только без тегов', async () => {
        expect(field().placeholder).toBe('');

        control().setValue([]);
        await settle(fixture);

        expect(field().placeholder).toBe('Введите тег');
    });

    it('errorMessage снаружи показывается сразу', async () => {
        fixture.componentInstance.errorMessage.set('Не больше 5 тегов');
        await settle(fixture);

        expect(text(host(fixture).querySelector('#tags-error'))).toBe('Не больше 5 тегов');
    });

    it('control.disable() блокирует поле и кнопки удаления', async () => {
        control().disable();
        await settle(fixture);

        expect(field().disabled).toBe(true);
        expect(query<HTMLButtonElement>(host(fixture), '.app-tags-input__remove').disabled).toBe(
            true,
        );
    });
});
