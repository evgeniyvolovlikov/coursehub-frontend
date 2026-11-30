import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { beforeEach, describe, expect, it } from 'vitest';

import { host, query, settle } from '../../../testing/ui';
import { LinkComponent, type LinkTarget, type LinkVariant } from './link.component';

@Component({
    selector: 'app-link-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LinkComponent],
    template: `
        <a
            app-link
            href="https://angular.dev"
            [variant]="variant()"
            [target]="target()"
            [rel]="rel()"
            [isActive]="active()"
            >Документация</a
        >
    `,
})
class LinkTestHostComponent {
    readonly variant = signal<LinkVariant>('primary');
    readonly target = signal<LinkTarget>('_self');
    readonly rel = signal<string | null>(null);
    readonly active = signal(false);
}

describe('LinkComponent', () => {
    let fixture: ComponentFixture<LinkTestHostComponent>;
    const link = (): HTMLAnchorElement => query<HTMLAnchorElement>(host(fixture), 'a');

    beforeEach(async () => {
        fixture = TestBed.createComponent(LinkTestHostComponent);
        await settle(fixture);
    });

    it('остаётся ссылкой: href, текст в .link, класс варианта', () => {
        expect(link().getAttribute('href')).toBe('https://angular.dev');
        expect(query(link(), '.link').textContent).toBe('Документация');
        expect([...link().classList].sort()).toEqual(['app-link', 'app-link--primary']);
        expect(link().getAttribute('target')).toBe('_self');
        expect(link().getAttribute('rel')).toBeNull();
    });

    it('вариант и активное состояние — классы', async () => {
        fixture.componentInstance.variant.set('underline');
        fixture.componentInstance.active.set(true);
        await settle(fixture);

        // Порядок классов при [class]-биндинге не гарантирован — проверяем набор
        expect([...link().classList].sort()).toEqual([
            'app-link',
            'app-link--active',
            'app-link--underline',
        ]);
    });

    it('target="_blank" без rel — noopener noreferrer автоматически', async () => {
        fixture.componentInstance.target.set('_blank');
        await settle(fixture);

        expect(link().getAttribute('target')).toBe('_blank');
        expect(link().getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('явный rel не перезаписывается', async () => {
        fixture.componentInstance.target.set('_blank');
        fixture.componentInstance.rel.set('noopener');
        await settle(fixture);

        expect(link().getAttribute('rel')).toBe('noopener');
    });
});
