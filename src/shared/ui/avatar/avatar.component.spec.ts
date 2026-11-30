import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { beforeEach, describe, expect, it } from 'vitest';

import { host, provideTestIcons, query, settle, text } from '../../../testing/ui';
import { AvatarComponent } from './avatar.component';

const SRC = 'https://avatars.example.com/u/1.png';

describe('AvatarComponent', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: provideTestIcons() });
    });

    async function setup(
        inputs: Record<string, unknown> = {},
    ): Promise<ComponentFixture<AvatarComponent>> {
        const fixture = TestBed.createComponent(AvatarComponent);
        for (const [name, value] of Object.entries(inputs)) {
            fixture.componentRef.setInput(name, value);
        }
        await settle(fixture);
        return fixture;
    }

    it('без картинки — инициалы из имени и фамилии', async () => {
        const fixture = await setup({ name: 'евгений петров' });

        expect(text(query(host(fixture), '.avatar__initials'))).toBe('ЕП');
        expect(host(fixture).querySelector('img')).toBeNull();
    });

    it('без имени — «?», а обёртка сама называет себя «Пользователь»', async () => {
        const fixture = await setup();
        const wrapper = query(host(fixture), '.avatar__wrapper');

        expect(text(query(host(fixture), '.avatar__initials'))).toBe('?');
        expect(wrapper.getAttribute('role')).toBe('img');
        expect(wrapper.getAttribute('aria-label')).toBe('Пользователь');
    });

    it('с именем картинка декоративная: имя не звучит дважды', async () => {
        const fixture = await setup({ name: 'Анна', label: 'Студент', src: SRC });
        const wrapper = query(host(fixture), '.avatar__wrapper');

        expect(wrapper.getAttribute('role')).toBeNull();
        expect(wrapper.getAttribute('aria-hidden')).toBe('true');
        expect(text(query(host(fixture), '.avatar__label'))).toBe('Студент');
        expect(text(query(host(fixture), '.avatar__text'))).toBe('Анна');
    });

    it('пока картинка грузится — скелетон; после load — картинка видна', async () => {
        const fixture = await setup({ name: 'Анна', src: SRC });
        const img = query<HTMLImageElement>(host(fixture), 'img');

        expect(host(fixture).querySelector('.avatar__skeleton')).not.toBeNull();
        expect(img.classList).toContain('avatar__img--hidden');

        img.dispatchEvent(new Event('load'));
        await settle(fixture);

        expect(host(fixture).querySelector('.avatar__skeleton')).toBeNull();
        expect(img.classList).not.toContain('avatar__img--hidden');
    });

    it('картинка не загрузилась — инициалы вместо «сломанной» иконки', async () => {
        const fixture = await setup({ name: 'Анна Смирнова', src: SRC });

        query(host(fixture), 'img').dispatchEvent(new Event('error'));
        await settle(fixture);

        expect(host(fixture).querySelector('img')).toBeNull();
        expect(text(query(host(fixture), '.avatar__initials'))).toBe('АС');
    });

    it('новый src после ошибки снова пробует загрузить картинку', async () => {
        const fixture = await setup({ name: 'Анна', src: SRC });
        query(host(fixture), 'img').dispatchEvent(new Event('error'));
        await settle(fixture);

        fixture.componentRef.setInput('src', 'https://avatars.example.com/u/2.png');
        await settle(fixture);

        expect(host(fixture).querySelector('img')?.getAttribute('src')).toContain('/u/2.png');
    });

    it('размер — класс модификатора; withChevron — иконка chevron-down', async () => {
        const fixture = await setup({ size: 'lg', withChevron: true });

        expect(query(host(fixture), '.avatar').classList).toContain('avatar--lg');
        expect(host(fixture).querySelector('[data-icon="chevron-down"]')).not.toBeNull();
    });
});
