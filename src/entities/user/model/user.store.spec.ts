import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { profileResponse } from '../../../testing/fixtures/api-responses';
import { UserStore } from './user.store';

const PROFILE_URL = '/api/profile/me';

/**
 * UserStore — источник правды о сессии для шапки, гвардов и кабинета.
 * Ключевые свойства: один GET на всех параллельных подписчиков, 401 — штатный гость,
 * сбой сети не «запоминает» гостя (следующая навигация повторит запрос).
 */
describe('UserStore', () => {
    let store: UserStore;
    let backend: HttpTestingController;

    function setup(platform: 'browser' | 'server' = 'browser'): void {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: PLATFORM_ID, useValue: platform },
            ],
        });
        store = TestBed.inject(UserStore);
        backend = TestBed.inject(HttpTestingController);
    }

    afterEach(() => backend.verify());

    it('загружает профиль: вошедший админ', async () => {
        setup();
        const loaded = firstValueFrom(store.load());
        expect(store.isLoading()).toBe(true);

        backend.expectOne(PROFILE_URL).flush(profileResponse);

        await expect(loaded).resolves.toMatchObject({ username: profileResponse.username });
        expect(store.isLoaded()).toBe(true);
        expect(store.isLoading()).toBe(false);
        expect(store.isAuthenticated()).toBe(true);
        expect(store.isAdmin()).toBe(true);
        expect(store.username()).toBe(profileResponse.username);
    });

    it('параллельные load() делят один запрос (гварды + initializer)', async () => {
        setup();
        const first = firstValueFrom(store.load());
        const second = firstValueFrom(store.load());

        backend.expectOne(PROFILE_URL).flush(profileResponse);

        await Promise.all([first, second]);
        expect(store.isAuthenticated()).toBe(true);
    });

    it('401 — штатный гость: сессия известна, ошибки нет', async () => {
        setup();
        const loaded = firstValueFrom(store.load());

        backend.expectOne(PROFILE_URL).flush(null, { status: 401, statusText: 'Unauthorized' });

        await expect(loaded).resolves.toBeNull();
        expect(store.isLoaded()).toBe(true);
        expect(store.isAuthenticated()).toBe(false);
        expect(store.loadError()).toBeNull();
    });

    it('сбой сервера — гостем не считаем, следующий load() спросит снова', async () => {
        setup();
        const failed = firstValueFrom(store.load());
        backend.expectOne(PROFILE_URL).flush(null, { status: 500, statusText: 'Server Error' });

        await expect(failed).resolves.toBeNull();
        expect(store.isLoaded()).toBe(false);
        expect(store.loadError()).not.toBeNull();

        const retry = firstValueFrom(store.load());
        backend.expectOne(PROFILE_URL).flush(profileResponse);
        await retry;

        expect(store.isAuthenticated()).toBe(true);
        expect(store.loadError()).toBeNull();
    });

    it('SSR: без запроса — сразу гость (cookie браузера на сервер не попадают)', async () => {
        setup('server');

        await expect(firstValueFrom(store.load())).resolves.toBeNull();
        backend.expectNone(PROFILE_URL);
        expect(store.isLoaded()).toBe(true);
        expect(store.isAuthenticated()).toBe(false);
    });

    it('успешная загрузка закрывает окно входа', async () => {
        setup();
        store.openAuthModal();
        const loaded = firstValueFrom(store.load());
        backend.expectOne(PROFILE_URL).flush(profileResponse);
        await loaded;

        expect(store.isAuthModalOpen()).toBe(false);
    });

    it('clear(): после выхода точно гость — гвардам не нужен лишний запрос', async () => {
        setup();
        const loaded = firstValueFrom(store.load());
        backend.expectOne(PROFILE_URL).flush(profileResponse);
        await loaded;

        store.clear();

        expect(store.profile()).toBeNull();
        expect(store.isLoaded()).toBe(true);
        expect(store.isAuthenticated()).toBe(false);
    });
});
