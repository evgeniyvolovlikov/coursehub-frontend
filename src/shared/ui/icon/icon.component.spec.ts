import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { afterEach, describe, expect, it } from 'vitest';

import { host, provideTestIcons, query, settle } from '../../../testing/ui';
import { IconComponent } from './icon.component';

async function setup(inputs: Record<string, unknown>): Promise<ComponentFixture<IconComponent>> {
    const fixture = TestBed.createComponent(IconComponent);
    for (const [name, value] of Object.entries(inputs)) {
        fixture.componentRef.setInput(name, value);
    }
    await settle(fixture);
    return fixture;
}

describe('IconComponent', () => {
    describe('отрисовка', () => {
        it('вставляет SVG иконки по имени', async () => {
            TestBed.configureTestingModule({ providers: provideTestIcons() });
            const fixture = await setup({ name: 'book-open' });

            expect(host(fixture).querySelector('svg[data-icon="book-open"]')).not.toBeNull();
        });

        it('без description — декоративная: aria-hidden, без role', async () => {
            TestBed.configureTestingModule({ providers: provideTestIcons() });
            const fixture = await setup({ name: 'bell' });
            const wrapper = query(host(fixture), '.icon-wrapper');

            expect(wrapper.getAttribute('aria-hidden')).toBe('true');
            expect(wrapper.getAttribute('role')).toBeNull();
        });

        it('с description — role="img" и подпись для скринридера', async () => {
            TestBed.configureTestingModule({ providers: provideTestIcons() });
            const fixture = await setup({ name: 'bell', description: 'Уведомления' });
            const wrapper = query(host(fixture), '.icon-wrapper');

            expect(wrapper.getAttribute('role')).toBe('img');
            expect(wrapper.getAttribute('aria-label')).toBe('Уведомления');
        });

        it('размер — класс модификатора', async () => {
            TestBed.configureTestingModule({ providers: provideTestIcons() });
            const fixture = await setup({ name: 'bell', size: 'xl' });

            expect(query(host(fixture), '.icon-wrapper').classList).toContain('icon--size-xl');
        });

        it('смена name подставляет другую иконку', async () => {
            TestBed.configureTestingModule({ providers: provideTestIcons() });
            const fixture = await setup({ name: 'sun' });

            fixture.componentRef.setInput('name', 'moon');
            await settle(fixture);

            expect(host(fixture).querySelector('svg[data-icon="moon"]')).not.toBeNull();
            expect(host(fixture).querySelector('svg[data-icon="sun"]')).toBeNull();
        });
    });

    describe('загрузка из /icons (браузер)', () => {
        let http: HttpTestingController;

        afterEach(() => {
            http.verify();
        });

        function configure(): void {
            TestBed.configureTestingModule({
                providers: [provideHttpClient(), provideHttpClientTesting()],
            });
            http = TestBed.inject(HttpTestingController);
        }

        it('один запрос на имя: одинаковые иконки делят результат', async () => {
            configure();
            const first = await setup({ name: 'heart' });
            const second = await setup({ name: 'heart' });

            http.expectOne('/icons/heart.svg').flush('<svg id="heart"></svg>');
            await settle(first);
            await settle(second);

            expect(host(first).querySelector('svg#heart')).not.toBeNull();
            expect(host(second).querySelector('svg#heart')).not.toBeNull();
        });

        it('из SVG вырезается активное содержимое (script, on*)', async () => {
            configure();
            const fixture = await setup({ name: 'star' });

            http.expectOne('/icons/star.svg').flush(
                '<svg onload="alert(1)"><script>alert(2)</script><path d="M0 0"/></svg>',
            );
            await settle(fixture);

            const svg = query(host(fixture), 'svg');
            expect(svg.getAttribute('onload')).toBeNull();
            expect(svg.querySelector('script')).toBeNull();
            expect(svg.querySelector('path')).not.toBeNull();
        });

        it('ошибка загрузки не «залипает»: следующая иконка с тем же именем запросит снова', async () => {
            configure();
            await setup({ name: 'link' });
            http.expectOne('/icons/link.svg').flush('', { status: 404, statusText: 'Not Found' });

            const retry = await setup({ name: 'link' });
            http.expectOne('/icons/link.svg').flush('<svg id="link"></svg>');
            await settle(retry);

            expect(host(retry).querySelector('svg#link')).not.toBeNull();
        });
    });
});
