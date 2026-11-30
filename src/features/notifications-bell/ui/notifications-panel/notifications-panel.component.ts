import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { NotificationItemComponent, NotificationStore } from '@entities/notification';

import { AppNotification } from '@shared/api/contracts';
import { ButtonComponent } from '@shared/ui/button';

/**
 * Содержимое панели колокольчика. Создаётся, только когда панель открыта (app-dropdown
 * рендерит содержимое по открытию), поэтому список загружается заново при каждом открытии.
 */
@Component({
    selector: 'app-notifications-panel',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NotificationItemComponent, ButtonComponent, TranslocoPipe],
    template: `
        <div class="notifications-panel">
            <div class="notifications-panel__header">
                <span class="notifications-panel__title">{{
                    'notifications.title' | transloco
                }}</span>
                @if (store.unreadCount() > 0) {
                    <button
                        type="button"
                        class="notifications-panel__read-all"
                        (click)="store.markAllRead()"
                    >
                        {{ 'notifications.readAll' | transloco }}
                    </button>
                }
            </div>

            @if (store.isLoading() && !store.isLoaded()) {
                <p class="notifications-panel__state">{{ 'common.states.loading' | transloco }}</p>
            } @else if (store.error(); as message) {
                <p
                    class="notifications-panel__state notifications-panel__state--error"
                    role="alert"
                >
                    {{ message }}
                </p>
            } @else if (store.items().length === 0) {
                <p class="notifications-panel__state">{{ 'notifications.empty' | transloco }}</p>
            }

            <ul class="notifications-panel__list">
                @for (item of store.items(); track item.id) {
                    <li>
                        <app-notification-item
                            [notification]="item"
                            [now]="now"
                            (opened)="opened.emit(item)"
                        />
                    </li>
                }
            </ul>

            @if (store.hasMore()) {
                <button
                    app-button
                    type="button"
                    variant="clear"
                    size="s"
                    [fullWidth]="true"
                    [loading]="store.isLoadingMore()"
                    (click)="store.loadMore()"
                >
                    {{ 'notifications.more' | transloco }}
                </button>
            }
        </div>
    `,
    styleUrl: './notifications-panel.component.scss',
})
export class NotificationsPanelComponent {
    protected readonly store = inject(NotificationStore);
    /** «5 мин назад» — на момент открытия панели */
    protected readonly now = new Date();

    readonly opened = output<AppNotification>();

    constructor() {
        this.store.loadList();
        this.store.refreshCount();
    }
}
