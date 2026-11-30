import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { type Observable, Subject, firstValueFrom, of, throwError } from 'rxjs';
import { type MockInstance, describe, expect, it, vi } from 'vitest';

import type { OAuthProviderSlug } from '@shared/api/contracts';
import { RouteBuilder } from '@shared/config/routes.config';

import { AuthApiService } from '../api/auth-api.service';
import { AuthStore } from './auth.store';
import { UserStore } from './user.store';

interface AuthApiFake {
    providers: () => Observable<OAuthProviderSlug[]>;
    logout: () => Observable<void>;
    deleteAccount: () => Observable<void>;
    login: () => void;
}

interface Setup {
    readonly store: AuthStore;
    readonly navigate: MockInstance<Router['navigateByUrl']>;
    readonly clear: MockInstance<UserStore['clear']>;
}

function setup(api: Partial<AuthApiFake>): Setup {
    const fake: AuthApiFake = {
        providers: () => of(['yandex']),
        logout: () => of(undefined),
        deleteAccount: () => of(undefined),
        login: vi.fn(),
        ...api,
    };
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            provideHttpClient(),
            provideHttpClientTesting(),
            { provide: AuthApiService, useValue: fake },
        ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const userStore = TestBed.inject(UserStore);
    const clear = vi.spyOn(userStore, 'clear');
    return { store: TestBed.inject(AuthStore), navigate, clear };
}

describe('AuthStore', () => {
    describe('способы входа', () => {
        it('в интерфейсе только Яндекс ID, даже если сервер вернул GitHub и Google', () => {
            const { store } = setup({ providers: () => of(['github', 'yandex', 'google']) });

            store.loadProviders();

            expect(store.providers()).toEqual(['yandex']);
        });

        it('сервер недоступен — показываем Яндекс ID', () => {
            const { store } = setup({ providers: () => throwError(() => new Error('network')) });

            store.loadProviders();

            expect(store.providers()).toEqual(['yandex']);
        });

        it('один запрос за сессию вкладки', () => {
            const providers = vi.fn(() => of<OAuthProviderSlug[]>(['yandex']));
            const { store } = setup({ providers });

            store.loadProviders();
            store.loadProviders();

            expect(providers).toHaveBeenCalledTimes(1);
        });

        it('до ответа сервера список не известен (null), а не пустой', () => {
            const response = new Subject<OAuthProviderSlug[]>();
            const { store } = setup({ providers: () => response });

            store.loadProviders();
            expect(store.providers()).toBeNull();

            response.next(['yandex']);
            expect(store.providers()).toEqual(['yandex']);
        });
    });

    describe('выход', () => {
        it('сбрасывает сессию и ведёт на главную', async () => {
            const { store, navigate, clear } = setup({});

            await firstValueFrom(store.logout(), { defaultValue: undefined });

            expect(clear).toHaveBeenCalled();
            expect(navigate).toHaveBeenCalledWith(RouteBuilder.HOME());
        });

        it('ошибка сервера при выходе — локальная сессия всё равно сброшена', async () => {
            const { store, navigate, clear } = setup({
                logout: () => throwError(() => new Error('network')),
            });

            await firstValueFrom(store.logout(), { defaultValue: undefined });

            expect(clear).toHaveBeenCalled();
            expect(navigate).toHaveBeenCalledWith(RouteBuilder.HOME());
        });
    });

    describe('удаление аккаунта', () => {
        it('после успеха сбрасывает сессию', async () => {
            const { store, clear } = setup({});

            await firstValueFrom(store.deleteAccount(), { defaultValue: undefined });

            expect(clear).toHaveBeenCalled();
        });

        it('ошибка — аккаунт не удалён: сессия остаётся, ошибка доходит до UI', async () => {
            const { store, navigate, clear } = setup({
                deleteAccount: () => throwError(() => new Error('server')),
            });

            await expect(firstValueFrom(store.deleteAccount())).rejects.toThrow('server');
            expect(clear).not.toHaveBeenCalled();
            expect(navigate).not.toHaveBeenCalled();
        });
    });
});
