import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, query, settle } from '../../../testing/ui';
import { BadgeComponent, type BadgeSize, type BadgeVariant } from './badge.component';

@Component({
    selector: 'app-badge-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [BadgeComponent],
    template: `<app-badge
        [variant]="variant()"
        [size]="size()"
        >THEORY</app-badge
    >`,
})
class BadgeTestHostComponent {
    readonly variant = signal<BadgeVariant>('primary');
    readonly size = signal<BadgeSize>('md');
}

describe('BadgeComponent', () => {
    it('проецирует текст и по умолчанию primary / md', async () => {
        const fixture = TestBed.createComponent(BadgeTestHostComponent);
        await settle(fixture);
        const badge = query(host(fixture), 'app-badge');

        expect(badge.textContent).toBe('THEORY');
        // Порядок классов при [class]-биндинге не гарантирован — проверяем набор
        expect([...badge.classList].sort()).toEqual(['badge', 'badge--md', 'badge--primary']);
    });

    it('классы меняются вместе с inputs', async () => {
        const fixture = TestBed.createComponent(BadgeTestHostComponent);
        await settle(fixture);

        fixture.componentInstance.variant.set('error');
        fixture.componentInstance.size.set('lg');
        await settle(fixture);

        expect([...query(host(fixture), 'app-badge').classList].sort()).toEqual([
            'badge',
            'badge--error',
            'badge--lg',
        ]);
    });
});
