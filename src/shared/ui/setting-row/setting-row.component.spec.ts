import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, query, settle, text } from '../../../testing/ui';
import { SettingRowComponent } from './setting-row.component';

@Component({
    selector: 'app-setting-row-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SettingRowComponent],
    template: `
        <app-setting-row
            label="Автовоспроизведение"
            [description]="description()"
        >
            <button
                class="control"
                type="button"
            >
                Вкл
            </button>
        </app-setting-row>
    `,
})
class SettingRowTestHostComponent {
    readonly description = signal('Следующий урок начнётся сам.');
}

describe('SettingRowComponent', () => {
    it('название, пояснение и контрол справа', async () => {
        const fixture = TestBed.createComponent(SettingRowTestHostComponent);
        await settle(fixture);

        expect(text(query(host(fixture), '.setting-row__label'))).toBe('Автовоспроизведение');
        expect(text(query(host(fixture), '.setting-row__description'))).toBe(
            'Следующий урок начнётся сам.',
        );
        expect(query(host(fixture), '.setting-row__control .control')).toBeTruthy();
    });

    it('без пояснения абзаца нет', async () => {
        const fixture = TestBed.createComponent(SettingRowTestHostComponent);
        fixture.componentInstance.description.set('');
        await settle(fixture);

        expect(host(fixture).querySelector('.setting-row__description')).toBeNull();
    });
});
