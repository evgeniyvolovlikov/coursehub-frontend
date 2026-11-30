import { TestBed } from '@angular/core/testing';

import { describe, expect, it } from 'vitest';

import { host, provideTestIcons, query, settle, text } from '../../../testing/ui';
import { ContentPlaceholderComponent } from './content-placeholder.component';

describe('ContentPlaceholderComponent', () => {
    it('показывает видеоплейсхолдер без загрузки видео', async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        const fixture = TestBed.createComponent(ContentPlaceholderComponent);
        fixture.componentRef.setInput('kind', 'video');
        await settle(fixture);

        const root = host(fixture);
        expect(text(root)).toBe('Здесь будет ваш видеоурок');
        expect(query(root, '.content-placeholder').style.aspectRatio).toBe('16 / 9');
        expect(root.querySelector('[data-icon="circle-play"]')).not.toBeNull();
        expect(root.querySelector('video, iframe, img')).toBeNull();
    });

    it('поддерживает другой тип контента, подпись и пропорции', async () => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
        const fixture = TestBed.createComponent(ContentPlaceholderComponent);
        fixture.componentRef.setInput('kind', 'avatar');
        await settle(fixture);

        expect(text(host(fixture))).toBe('Здесь будет фотография автора');
        expect(query(host(fixture), '.content-placeholder').style.aspectRatio).toBe('1 / 1');

        fixture.componentRef.setInput('kind', 'banner');
        fixture.componentRef.setInput('label', 'Обложка');
        fixture.componentRef.setInput('ratio', '16 / 9');
        await settle(fixture);

        expect(text(host(fixture))).toBe('Обложка');
        expect(query(host(fixture), '.content-placeholder').style.aspectRatio).toBe('16 / 9');
    });
});
