import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { describe, expect, it } from 'vitest';

import { host, query, settle } from '../../../testing/ui';
import { CheckboxComponent } from './checkbox.component';

@Component({
    selector: 'app-checkbox-model-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CheckboxComponent],
    template: `<app-checkbox
        [(checked)]="checked"
        [disabled]="disabled()"
        >Согласен</app-checkbox
    >`,
})
class CheckboxModelHostComponent {
    readonly checked = signal(false);
    readonly disabled = signal(false);
}

@Component({
    selector: 'app-checkbox-form-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CheckboxComponent, ReactiveFormsModule],
    template: `<app-checkbox [formControl]="control">Субтитры</app-checkbox>`,
})
class CheckboxFormHostComponent {
    readonly control = new FormControl(true, { nonNullable: true });
}

const input = (fixture: ComponentFixture<unknown>): HTMLInputElement =>
    query<HTMLInputElement>(host(fixture), 'input[type="checkbox"]');

/** Клик по нативному чекбоксу: браузер сам меняет checked и шлёт change */
function toggle(field: HTMLInputElement): void {
    field.checked = !field.checked;
    field.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('CheckboxComponent', () => {
    describe('через [(checked)]', () => {
        it('проецирует подпись внутрь label', async () => {
            const fixture = TestBed.createComponent(CheckboxModelHostComponent);
            await settle(fixture);

            expect(query(host(fixture), '.checkbox__label').textContent?.trim()).toBe('Согласен');
            expect(input(fixture).closest('label')).not.toBeNull();
        });

        it('change отдаёт значение наружу', async () => {
            const fixture = TestBed.createComponent(CheckboxModelHostComponent);
            await settle(fixture);

            toggle(input(fixture));
            await settle(fixture);

            expect(fixture.componentInstance.checked()).toBe(true);
        });

        it('значение снаружи отражается в чекбоксе', async () => {
            const fixture = TestBed.createComponent(CheckboxModelHostComponent);
            await settle(fixture);

            fixture.componentInstance.checked.set(true);
            await settle(fixture);

            expect(input(fixture).checked).toBe(true);
        });

        it('disabled — нативный атрибут и класс', async () => {
            const fixture = TestBed.createComponent(CheckboxModelHostComponent);
            fixture.componentInstance.disabled.set(true);
            await settle(fixture);

            expect(input(fixture).disabled).toBe(true);
            expect(query(host(fixture), '.checkbox').classList).toContain('checkbox--disabled');
        });
    });

    describe('в реактивной форме', () => {
        it('начальное значение контрола — в чекбоксе', async () => {
            const fixture = TestBed.createComponent(CheckboxFormHostComponent);
            await settle(fixture);

            expect(input(fixture).checked).toBe(true);
        });

        it('изменение пишет в контрол и помечает его touched', async () => {
            const fixture = TestBed.createComponent(CheckboxFormHostComponent);
            await settle(fixture);

            toggle(input(fixture));
            await settle(fixture);

            const { control } = fixture.componentInstance;
            expect(control.value).toBe(false);
            expect(control.touched).toBe(true);
        });

        it('control.disable() блокирует чекбокс', async () => {
            const fixture = TestBed.createComponent(CheckboxFormHostComponent);
            await settle(fixture);

            fixture.componentInstance.control.disable();
            await settle(fixture);

            expect(input(fixture).disabled).toBe(true);
        });
    });
});
