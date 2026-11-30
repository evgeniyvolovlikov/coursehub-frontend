import { isPlatformServer } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';
import { Observable, catchError, finalize, of, shareReplay, tap } from 'rxjs';

import { apiStatusOf, getErrorMessage } from '@shared/api/api-error';
import { UpdateProfileDto, UserProfile } from '@shared/api/contracts';
import { createMutationState } from '@shared/api/request-state';
import { injectTranslate } from '@shared/i18n';

import { UserApiService } from '../api/user-api.service';

/**
 * Сессия пользователя. Root-синглтон: профиль нужен шапке, гвардам и аккаунту.
 */
@Injectable({ providedIn: 'root' })
export class UserStore {
    private readonly translate = injectTranslate();
    private readonly transloco = inject(TranslocoService);
    private readonly userApi = inject(UserApiService);
    private readonly isServer = isPlatformServer(inject(PLATFORM_ID));

    private readonly profileState = signal<UserProfile | null>(null);
    private readonly loadingState = signal(false);
    private readonly loadedState = signal(false);
    private readonly loadErrorState = signal<string | null>(null);
    private readonly authModalOpenState = signal(false);

    /** Мутации профиля: pending + ошибка — единым помощником, как в остальных сторах */
    private readonly mutation = createMutationState();

    readonly profile = this.profileState.asReadonly();
    readonly isLoading = this.loadingState.asReadonly();
    readonly isLoaded = this.loadedState.asReadonly();
    readonly loadError = this.loadErrorState.asReadonly();
    readonly isSaving = this.mutation.pending;
    readonly saveError = this.mutation.error;
    readonly isAuthModalOpen = this.authModalOpenState.asReadonly();

    readonly isAuthenticated = computed(() => this.profileState() !== null);
    readonly isAdmin = computed(() => this.profileState()?.role === 'ADMIN');
    readonly username = computed(() => this.profileState()?.username ?? null);
    readonly avatarUrl = computed(() => this.profileState()?.avatarUrl ?? null);

    /** Один in-flight GET /profile/me на всех параллельных подписчиков (гварды + initializer) */
    private inFlight$: Observable<UserProfile | null> | null = null;

    openAuthModal(): void {
        this.authModalOpenState.set(true);
    }

    closeAuthModal(): void {
        this.authModalOpenState.set(false);
    }

    /**
     * Загрузка сессии. Никогда не эмитит ошибку: 401/403 — штатный гость,
     * сеть/5xx — isLoaded остаётся false, и следующая навигация повторит запрос.
     */
    load(): Observable<UserProfile | null> {
        // SSR рендерит страницу гостя: cookie браузера серверу не пересылаются (так кэш
        // и HTML не смешивают чужие данные), поэтому без запроса — сразу «гость».
        // Вошедшим server.ts отдаёт клиентскую сборку, и сессия грузится уже в браузере.
        if (this.isServer) {
            this.profileState.set(null);
            this.loadedState.set(true);
            return of(null);
        }
        if (this.inFlight$) return this.inFlight$;

        this.loadingState.set(true);
        this.loadErrorState.set(null);

        this.inFlight$ = this.userApi.getMyProfile().pipe(
            tap((profile) => {
                this.profileState.set(profile);
                this.loadedState.set(true);
                this.closeAuthModal();
            }),
            catchError((err: unknown) => {
                const status = apiStatusOf(err);
                if (status === 401 || status === 403) {
                    this.profileState.set(null);
                    this.loadedState.set(true);
                } else {
                    this.loadErrorState.set(
                        getErrorMessage(err, this.transloco.translate('errors.unexpected')),
                    );
                }
                return of(null);
            }),
            finalize(() => {
                this.loadingState.set(false);
                this.inFlight$ = null;
            }),
            // БЫЛО: share() — поздний подписчик после завершения запускал второй GET.
            // shareReplay без refCount: результат доступен всем, кто подписался до finalize
            shareReplay({ bufferSize: 1, refCount: false }),
        );

        return this.inFlight$;
    }

    /** PATCH /api/profile/me. Ответ — актуальный профиль, кладём в стейт целиком */
    updateProfile(dto: UpdateProfileDto): Observable<UserProfile> {
        return this.mutation.track(
            this.userApi
                .updateMyProfile(dto)
                .pipe(tap((updated) => this.profileState.set(updated))),
            this.translate('account.profile.updateError'),
        );
    }

    clear(): void {
        this.profileState.set(null);
        // loaded=true: после logout мы ТОЧНО знаем, что это гость — гвардам не нужен лишний GET
        this.loadedState.set(true);
        this.loadErrorState.set(null);
        this.mutation.clearError();
        this.closeAuthModal();
    }
}
