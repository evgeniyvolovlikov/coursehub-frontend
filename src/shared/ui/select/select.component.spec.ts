import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { beforeEach, describe, expect, it } from 'vitest';

import { blur, host, query, queryAll, settle, text } from '../../../testing/ui';
import type { SelectOption, SelectOptionGroup } from './select.component';
import { SelectComponent } from './select.component';

const OPTIONS: SelectOption[] = [
    { value: 'QUESTION', label: 'Вопрос по курсу' },
    { value: 'BUG', label: 'Ошибка на сайте' },
    { value: 'OTHER', label: 'Другое', disabled: true },
];

const GROUPS: SelectOptionGroup[] = [
    { label: 'Основы', options: [{ value: 'components', label: 'Компоненты' }] },
    { label: 'Реактивность', options: [{ value: 'signals', label: 'Signals' }] },
];

@Component({
    selector: 'app-select-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SelectComponent, ReactiveFormsModule],
    template: `
        <app-select
            [formControl]="control"
            label="Тема"
            [placeholder]="placeholder()"
            [options]="options()"
            [groups]="groups()"
            [errorMessage]="errorMessage()"
            id="topic"
        />
    `,
})
class SelectTestHostComponent {
    readonly control = new FormControl<string | null>(null, {
        validators: [Validators.required],
    });
    readonly placeholder = signal('Выберите тему');
    readonly options = signal<SelectOption[]>(OPTIONS);
    readonly groups = signal<SelectOptionGroup[]>([]);
    readonly errorMessage = signal('');
}

describe('SelectComponent', () => {
    let fixture: ComponentFixture<SelectTestHostComponent>;

    const select = (): HTMLSelectElement => query<HTMLSelectElement>(host(fixture), 'select');
    const error = (): HTMLElement | null => host(fixture).querySelector('#topic-error');

    function choose(value: string): void {
        select().value = value;
        select().dispatchEvent(new Event('change', { bubbles: true }));
    }

    beforeEach(async () => {
        fixture = TestBed.createComponent(SelectTestHostComponent);
        await settle(fixture);
    });

    it('placeholder — первая пустая опция; дальше опции из options', () => {
        const options = queryAll<HTMLOptionElement>(select(), 'option');

        expect(options.map((option) => text(option))).toEqual([
            'Выберите тему',
            'Вопрос по курсу',
            'Ошибка на сайте',
            'Другое',
        ]);
        expect(options[0]?.value).toBe('');
        expect(options[3]?.disabled).toBe(true);
        expect(select().value).toBe('');
    });

    it('label связан с select; обязательное поле отмечено', () => {
        expect(query<HTMLLabelElement>(host(fixture), 'label').htmlFor).toBe('topic');
        expect(select().id).toBe('topic');
        expect(select().getAttribute('aria-required')).toBe('true');
    });

    it('выбор пишет значение в контрол; пустая опция — null', async () => {
        choose('BUG');
        await settle(fixture);
        expect(fixture.componentInstance.control.value).toBe('BUG');

        choose('');
        await settle(fixture);
        expect(fixture.componentInstance.control.value).toBeNull();
    });

    it('значение контрола выбирает опцию', async () => {
        fixture.componentInstance.control.setValue('QUESTION');
        await settle(fixture);

        expect(select().value).toBe('QUESTION');
    });

    it('после ухода фокуса без выбора — «Поле обязательно для выбора»', async () => {
        expect(error()).toBeNull();

        blur(select());
        await settle(fixture);

        expect(text(error())).toBe('Поле обязательно для выбора');
        expect(select().getAttribute('aria-invalid')).toBe('true');
        expect(select().getAttribute('aria-describedby')).toBe('topic-error');
    });

    it('errorMessage снаружи показывается сразу', async () => {
        fixture.componentInstance.errorMessage.set('Тема недоступна');
        await settle(fixture);

        expect(text(error())).toBe('Тема недоступна');
    });

    it('группы — optgroup вместо плоского списка', async () => {
        fixture.componentInstance.groups.set(GROUPS);
        await settle(fixture);

        const groups = queryAll<HTMLOptGroupElement>(select(), 'optgroup');
        expect(groups.map((group) => group.label)).toEqual(['Основы', 'Реактивность']);
        expect(text(query(select(), 'optgroup option'))).toBe('Компоненты');
        expect(select().querySelector(':scope > option[value="BUG"]')).toBeNull();
    });

    it('control.disable() блокирует select', async () => {
        fixture.componentInstance.control.disable();
        await settle(fixture);

        expect(select().disabled).toBe(true);
    });

    it('без placeholder пустой опции нет', async () => {
        fixture.componentInstance.placeholder.set('');
        await settle(fixture);

        expect(select().querySelector('option[value=""]')).toBeNull();
    });
});
