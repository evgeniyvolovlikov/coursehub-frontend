import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { host, provideTestIcons, query, settle, text } from '../../../testing/ui';
import { ENVIRONMENT } from '../../config/environment.config';
import { CoverImageComponent } from './cover-image.component';

const SRC = '/covers/modern-angular.png';
const FALLBACK = '/icons/logo.svg';

describe('CoverImageComponent', () => {
    beforeEach(() => {
        // NgOptimizedImage в dev-режиме предупреждает о размерах картинки — jsdom не рисует
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    async function setup(
        inputs: Record<string, unknown>,
    ): Promise<ComponentFixture<CoverImageComponent>> {
        const fixture = TestBed.createComponent(CoverImageComponent);
        fixture.componentRef.setInput('alt', 'Обложка курса');
        for (const [name, value] of Object.entries(inputs)) {
            fixture.componentRef.setInput(name, value);
        }
        await settle(fixture);
        return fixture;
    }

    const coverImg = (fixture: ComponentFixture<CoverImageComponent>): HTMLImageElement | null =>
        host(fixture).querySelector<HTMLImageElement>('.cover-image__img');

    it('без src — заглушка-логотип, без основной картинки', async () => {
        const fixture = await setup({ src: null });

        expect(coverImg(fixture)).toBeNull();
        expect(
            query<HTMLImageElement>(host(fixture), '.cover-image__fallback-img').getAttribute(
                'src',
            ),
        ).toBe(FALLBACK);
    });

    it('в деморежиме заменяет внешнюю обложку локальным плейсхолдером', async () => {
        TestBed.configureTestingModule({
            providers: [
                ...provideTestIcons(),
                { provide: ENVIRONMENT, useValue: { demoMode: true, apiUrl: '/api' } },
            ],
        });
        const fixture = await setup({ src: 'https://example.test/cover.png' });
        const root = host(fixture);
        expect(text(root)).toBe('Здесь будет ваше изображение');
        expect(root.querySelector('img')).toBeNull();
        expect(root.querySelector('app-content-placeholder')).not.toBeNull();
    });

    it('с src — картинка с alt и скелетон до загрузки', async () => {
        const fixture = await setup({ src: SRC });
        const img = coverImg(fixture);

        expect(img?.getAttribute('src')).toContain(SRC);
        expect(img?.getAttribute('alt')).toBe('Обложка курса');
        expect(host(fixture).querySelector('.cover-image__skeleton')).not.toBeNull();
        expect(query(host(fixture), '.cover-image').classList).toContain('is-loading');
    });

    it('load убирает скелетон и показывает картинку', async () => {
        const fixture = await setup({ src: SRC });

        coverImg(fixture)?.dispatchEvent(new Event('load'));
        await settle(fixture);

        expect(host(fixture).querySelector('.cover-image__skeleton')).toBeNull();
        expect(coverImg(fixture)?.classList).toContain('cover-image__img--loaded');
    });

    it('error — заглушка вместо битой картинки', async () => {
        const fixture = await setup({ src: SRC });

        coverImg(fixture)?.dispatchEvent(new Event('error'));
        await settle(fixture);

        expect(coverImg(fixture)).toBeNull();
        expect(host(fixture).querySelector('.cover-image__fallback')).not.toBeNull();
    });

    it('новый src сбрасывает ошибку и пробует загрузить снова', async () => {
        const fixture = await setup({ src: SRC });
        coverImg(fixture)?.dispatchEvent(new Event('error'));
        await settle(fixture);

        fixture.componentRef.setInput('src', '/covers/other.png');
        await settle(fixture);

        expect(coverImg(fixture)?.getAttribute('src')).toContain('/covers/other.png');
    });
});
