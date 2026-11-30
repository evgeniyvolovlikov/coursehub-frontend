import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, query, settle, text } from '../../../testing/ui';
import { LoaderComponent } from './loader.component';

describe('LoaderComponent', () => {
    async function setup(
        inputs: Record<string, unknown> = {},
    ): Promise<ComponentFixture<LoaderComponent>> {
        const fixture = TestBed.createComponent(LoaderComponent);
        for (const [name, value] of Object.entries(inputs)) {
            fixture.componentRef.setInput(name, value);
        }
        await settle(fixture);
        return fixture;
    }

    it('role="status" с вежливым объявлением; спиннер скрыт от скринридера', async () => {
        const fixture = await setup();
        const status = query(host(fixture), '[role="status"]');

        expect(status.getAttribute('aria-live')).toBe('polite');
        expect(query(status, '.spinner').getAttribute('aria-hidden')).toBe('true');
    });

    it('по умолчанию — на весь экран', async () => {
        const fixture = await setup();

        expect(query(host(fixture), '.loader-backdrop').classList).toContain('is-global');
    });

    it('isGlobal=false — внутри родителя', async () => {
        const fixture = await setup({ isGlobal: false });

        expect(query(host(fixture), '.loader-backdrop').classList).not.toContain('is-global');
    });

    it('подпись показывается, только если задана', async () => {
        const empty = await setup();
        expect(host(empty).querySelector('.loader-label')).toBeNull();

        const labelled = await setup({ label: 'Загрузка курса…' });
        expect(text(query(host(labelled), '.loader-label'))).toBe('Загрузка курса…');
    });
});
