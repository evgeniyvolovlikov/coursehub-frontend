import { type Signal, type WritableSignal, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
    type ActivatedRouteSnapshot,
    type CanActivateFn,
    Router,
    type RouterStateSnapshot,
    UrlTree,
    provideRouter,
} from '@angular/router';

import { type Observable, firstValueFrom, isObservable, of, throwError } from 'rxjs';
import { type Mock, describe, expect, it, vi } from 'vitest';

import { UserStore } from '@entities/user';

import type { UserRole } from '@shared/api/contracts';
import { RouteBuilder } from '@shared/config/routes.config';

import { authGuard } from './auth.guard';
import { adminGuard } from './create-role.guard';
import { guestGuard } from './guest.guard';

/** Что вернёт сервер, если гвард попросит загрузить сессию */
type LoadOutcome = UserRole | 'guest' | 'network-error';

interface SessionOptions {
    /** Сессия уже известна (isLoaded) и кто это: роль или гость */
    readonly known?: UserRole | 'guest';
    /** Сессия ещё не загружена — что ответит load() */
    readonly onLoad?: LoadOutcome;
}

interface FakeUserStore {
    readonly isLoaded: WritableSignal<boolean>;
    readonly isAuthenticated: Signal<boolean>;
    readonly profile: Signal<{ role: UserRole } | null>;
    readonly load: Mock<() => Observable<null>>;
}

/**
 * UserStore в миниатюре: только то, что читают гварды через ensureUserLoaded.
 * load() меняет состояние так же, как настоящий стор (гость → loaded, сеть → нет).
 */
function fakeUserStore({ known, onLoad = 'guest' }: SessionOptions): FakeUserStore {
    const role = signal<UserRole | null>(known && known !== 'guest' ? known : null);
    const isLoaded = signal(known !== undefined);

    const load = vi.fn((): Observable<null> => {
        if (onLoad === 'network-error') return throwError(() => new Error('network'));
        role.set(onLoad === 'guest' ? null : onLoad);
        isLoaded.set(true);
        return of(null);
    });

    return {
        isLoaded,
        isAuthenticated: computed(() => role() !== null),
        profile: computed(() => {
            const current = role();
            return current ? { role: current } : null;
        }),
        load,
    };
}

function setup(session: SessionOptions): FakeUserStore {
    const store = fakeUserStore(session);
    TestBed.configureTestingModule({
        providers: [provideRouter([]), { provide: UserStore, useValue: store }],
    });
    return store;
}

/** true — пропустить; строка — адрес редиректа */
async function runGuard(guard: CanActivateFn): Promise<true | string> {
    const result = TestBed.runInInjectionContext(() =>
        guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    const value: unknown = isObservable(result) ? await firstValueFrom(result) : await result;
    if (value instanceof UrlTree) return TestBed.inject(Router).serializeUrl(value);
    expect(value).toBe(true);
    return true;
}

const url = (path: string): string => {
    const router = TestBed.inject(Router);
    return router.serializeUrl(router.createUrlTree([path]));
};

describe('authGuard', () => {
    it('пускает вошедшего', async () => {
        setup({ known: 'USER' });
        expect(await runGuard(authGuard)).toBe(true);
    });

    it('гостя отправляет на главную', async () => {
        setup({ known: 'guest' });
        expect(await runGuard(authGuard)).toBe(url(RouteBuilder.HOME()));
    });

    it('сессия не загружена — один раз грузит её и решает по ответу', async () => {
        const store = setup({ onLoad: 'USER' });
        expect(await runGuard(authGuard)).toBe(true);
        expect(store.load).toHaveBeenCalledTimes(1);
    });

    it('известная сессия — без лишнего запроса', async () => {
        const store = setup({ known: 'USER' });
        await runGuard(authGuard);
        expect(store.load).not.toHaveBeenCalled();
    });

    it('сбой сети при загрузке — как гость, без падения навигации', async () => {
        setup({ onLoad: 'network-error' });
        expect(await runGuard(authGuard)).toBe(url(RouteBuilder.HOME()));
    });
});

describe('guestGuard', () => {
    it('пускает гостя', async () => {
        setup({ known: 'guest' });
        expect(await runGuard(guestGuard)).toBe(true);
    });

    it('вошедшего отправляет в каталог', async () => {
        setup({ known: 'USER' });
        expect(await runGuard(guestGuard)).toBe(url(RouteBuilder.COURSE_CATALOG()));
    });

    it('сбой сети — считаем гостем и пускаем на лендинг', async () => {
        setup({ onLoad: 'network-error' });
        expect(await runGuard(guestGuard)).toBe(true);
    });
});

describe('adminGuard', () => {
    it('пускает админа', async () => {
        setup({ known: 'ADMIN' });
        expect(await runGuard(adminGuard)).toBe(true);
    });

    it('обычного пользователя отправляет на главную', async () => {
        setup({ known: 'USER' });
        expect(await runGuard(adminGuard)).toBe(url(RouteBuilder.HOME()));
    });

    it('гостя отправляет на главную', async () => {
        setup({ known: 'guest' });
        expect(await runGuard(adminGuard)).toBe(url(RouteBuilder.HOME()));
    });

    it('прямой заход по ссылке: сначала грузит сессию, потом проверяет роль', async () => {
        const store = setup({ onLoad: 'ADMIN' });
        expect(await runGuard(adminGuard)).toBe(true);
        expect(store.load).toHaveBeenCalledTimes(1);
    });
});
