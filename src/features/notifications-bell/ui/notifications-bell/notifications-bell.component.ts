import {
    ChangeDetectionStrategy,
    Component,
    DOCUMENT,
    DestroyRef,
    afterNextRender,
    computed,
    inject,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';
import { EMPTY, debounceTime, filter, fromEvent, merge, switchMap, timer } from 'rxjs';

import { NotificationStore } from '@entities/notification';
import { UserStore } from '@entities/user';

import { AppNotification } from '@shared/api/contracts';
import { COURSE_PAGE_QUERY, RouteBuilder } from '@shared/config/routes.config';
import { injectTranslate } from '@shared/i18n';
import { DropdownComponent } from '@shared/ui/dropdown';
import { IconComponent } from '@shared/ui/icon';

import { NotificationsPanelComponent } from '../notifications-panel/notifications-panel.component';

/** Ответы на комментарии — не чат: раз в минуту достаточно */
const POLL_INTERVAL_MS = 60_000;
/**
 * При загрузке страницы вход «мигает» (гость → проверка сессии → вошёл): ждём, пока
 * состояние устоится, иначе первый запрос счётчика тут же отменялся вторым
 */
const AUTH_SETTLE_MS = 300;

/**
 * Колокольчик в шапке: число непрочитанных и панель с ответами на комментарии.
 *
 * Счётчик опрашивается раз в минуту, только пока вкладка видна, и сразу при возвращении
 * на неё: фоновые вкладки не нагружают сервер. Выход из аккаунта сбрасывает стор.
 * Клик по уведомлению: «прочитано», переход в урок и прокрутка к ответу
 * (?lesson=…&comment=… — их применяет страница курса).
 */
@Component({
    selector: 'app-notifications-bell',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DropdownComponent, IconComponent, NotificationsPanelComponent, TranslocoPipe],
    template: `
        <app-dropdown
            align="end"
            [ariaLabel]="'notifications.title' | transloco"
            [triggerOnHover]="false"
            [mobileSheet]="true"
        >
            <span
                dropdownTrigger
                class="bell"
                [attr.aria-label]="label()"
                [attr.title]="label()"
            >
                <app-icon
                    name="bell"
                    size="m"
                />
                @if (store.badge(); as badge) {
                    <span
                        class="bell__badge"
                        aria-hidden="true"
                        >{{ badge }}</span
                    >
                }
            </span>

            <div dropdownContent>
                <app-notifications-panel (opened)="open($event)" />
            </div>
        </app-dropdown>
    `,
    styleUrl: './notifications-bell.component.scss',
})
export class NotificationsBellComponent {
    private readonly translate = injectTranslate();
    protected readonly store = inject(NotificationStore);
    private readonly userStore = inject(UserStore);
    private readonly router = inject(Router);
    private readonly document = inject(DOCUMENT);
    private readonly destroyRef = inject(DestroyRef);

    protected readonly label = computed(() => {
        const count = this.store.unreadCount();
        return count > 0
            ? this.translate('notifications.unread', { count })
            : this.translate('notifications.title');
    });

    constructor() {
        const isAuthenticated$ = toObservable(this.userStore.isAuthenticated);
        // Колокольчик виден только вошедшему: исчез — значит, вышли из аккаунта
        this.destroyRef.onDestroy(() => this.store.reset());

        // Только в браузере: на сервере нет ни вкладки, ни смысла опрашивать
        afterNextRender(() => {
            const isVisible = (): boolean => this.document.visibilityState === 'visible';
            isAuthenticated$
                .pipe(
                    debounceTime(AUTH_SETTLE_MS),
                    switchMap((authenticated) => {
                        if (!authenticated) {
                            this.store.reset();
                            return EMPTY;
                        }
                        return merge(
                            timer(0, POLL_INTERVAL_MS),
                            fromEvent(this.document, 'visibilitychange'),
                        ).pipe(filter(isVisible));
                    }),
                    takeUntilDestroyed(this.destroyRef),
                )
                .subscribe(() => this.store.refreshCount());
        });
    }

    protected open(notification: AppNotification): void {
        this.store.markRead(notification.id);
        // Панель закроется сама: app-dropdown закрывается на NavigationStart
        void this.router.navigateByUrl(
            this.router.createUrlTree(
                [RouteBuilder.COURSE_DETAILS(notification.lesson.courseSlug)],
                {
                    queryParams: {
                        [COURSE_PAGE_QUERY.LESSON]: notification.lesson.id,
                        [COURSE_PAGE_QUERY.COMMENT]: notification.comment.id,
                    },
                },
            ),
        );
    }
}
