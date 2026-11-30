import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { beforeEach, describe, expect, it } from 'vitest';

import { host, keydown, query, queryAll, settle, text } from '../../../testing/ui';
import type { TabItem } from './tabs.component';
import { TabsComponent } from './tabs.component';

type Tab = 'lessons' | 'articles' | 'comments';

const ITEMS: readonly TabItem<Tab>[] = [
    { id: 'lessons', label: 'Уроки', hint: '12' },
    { id: 'articles', label: 'Статьи' },
    { id: 'comments', label: 'Комментарии' },
];

@Component({
    selector: 'app-tabs-test-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TabsComponent],
    template: `
        <app-tabs
            #tabs
            [items]="items"
            [(value)]="active"
            ariaLabel="Понравилось"
        />
        <div
            role="tabpanel"
            [id]="tabs.panelId(active())"
            [attr.aria-labelledby]="tabs.tabId(active())"
        >
            {{ active() }}
        </div>
    `,
})
class TabsTestHostComponent {
    readonly items = ITEMS;
    readonly active = signal<Tab>('lessons');
}

describe('TabsComponent', () => {
    let fixture: ComponentFixture<TabsTestHostComponent>;

    const tabs = (): HTMLButtonElement[] =>
        queryAll<HTMLButtonElement>(host(fixture), '[role="tab"]');
    const tab = (index: number): HTMLButtonElement => {
        const element = tabs()[index];
        if (!element) throw new Error(`Нет вкладки №${index}`);
        return element;
    };
    const selected = (): string[] =>
        tabs()
            .filter((element) => element.getAttribute('aria-selected') === 'true')
            .map((element) => text(element.querySelector('.tabs__label')));

    beforeEach(async () => {
        fixture = TestBed.createComponent(TabsTestHostComponent);
        await settle(fixture);
    });

    it('tablist с подписью; вкладки с текстом и второй строкой', () => {
        expect(query(host(fixture), '[role="tablist"]').getAttribute('aria-label')).toBe(
            'Понравилось',
        );
        expect(tabs().map((element) => text(element.querySelector('.tabs__label')))).toEqual([
            'Уроки',
            'Статьи',
            'Комментарии',
        ]);
        expect(text(tab(0).querySelector('.tabs__hint'))).toBe('12');
        expect(tab(1).querySelector('.tabs__hint')).toBeNull();
    });

    it('активная вкладка: aria-selected и в порядке Tab только она (roving tabindex)', () => {
        expect(selected()).toEqual(['Уроки']);
        expect(tabs().map((element) => element.tabIndex)).toEqual([0, -1, -1]);
    });

    it('вкладка и панель связаны id', () => {
        const panel = query(host(fixture), '[role="tabpanel"]');

        expect(tab(0).getAttribute('aria-controls')).toBe(panel.id);
        expect(panel.getAttribute('aria-labelledby')).toBe(tab(0).id);
    });

    it('клик выбирает вкладку и отдаёт значение через [(value)]', async () => {
        tab(2).click();
        await settle(fixture);

        expect(fixture.componentInstance.active()).toBe('comments');
        expect(selected()).toEqual(['Комментарии']);
    });

    it('→ и ← по кругу, с переводом фокуса', async () => {
        tab(0).focus();

        keydown(tab(0), 'ArrowRight');
        await settle(fixture);
        expect(fixture.componentInstance.active()).toBe('articles');
        expect(document.activeElement).toBe(tab(1));

        keydown(tab(1), 'ArrowLeft');
        keydown(tab(0), 'ArrowLeft');
        await settle(fixture);
        expect(fixture.componentInstance.active()).toBe('comments');
        expect(document.activeElement).toBe(tab(2));
    });

    it('Home и End — первая и последняя вкладки', async () => {
        const end = keydown(tab(0), 'End');
        await settle(fixture);
        expect(fixture.componentInstance.active()).toBe('comments');
        expect(end.defaultPrevented).toBe(true);

        keydown(tab(2), 'Home');
        await settle(fixture);
        expect(fixture.componentInstance.active()).toBe('lessons');
    });

    it('другие клавиши не трогает', async () => {
        const event = keydown(tab(0), 'Enter');
        await settle(fixture);

        expect(event.defaultPrevented).toBe(false);
        expect(fixture.componentInstance.active()).toBe('lessons');
    });

    it('значение снаружи переключает вкладку', async () => {
        fixture.componentInstance.active.set('articles');
        await settle(fixture);

        expect(selected()).toEqual(['Статьи']);
    });
});
