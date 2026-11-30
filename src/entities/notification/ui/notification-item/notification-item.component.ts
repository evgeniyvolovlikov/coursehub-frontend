import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { AppNotification } from '@shared/api/contracts';
import { LanguageStore, injectTranslate } from '@shared/i18n';
import { formatRelativeTime } from '@shared/lib/time';

/**
 * Строка уведомления: кто ответил, в каком уроке, начало ответа и время.
 * Dumb: клик уходит наружу (opened), куда вести — решает фича.
 */
@Component({
    selector: 'app-notification-item',
    imports: [TranslocoPipe],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let item = notification();
        <button
            type="button"
            class="notification-item"
            [class.notification-item--unread]="!item.isRead"
            (click)="opened.emit()"
        >
            @if (!item.isRead) {
                <span
                    class="notification-item__dot"
                    aria-hidden="true"
                ></span>
            }
            <span class="notification-item__body">
                <span class="notification-item__title">
                    <strong>{{ actorName() }}</strong> {{ 'notifications.replied' | transloco }}
                </span>
                <span class="notification-item__excerpt">«{{ item.comment.excerpt }}»</span>
                <span class="notification-item__meta">
                    {{
                        'notifications.lessonMeta'
                            | transloco
                                : {
                                      number: item.lesson.number,
                                      title: item.lesson.title,
                                      time: time(),
                                  }
                    }}
                </span>
            </span>
            @if (!item.isRead) {
                <span class="notification-item__sr">{{
                    'notifications.unreadMark' | transloco
                }}</span>
            }
        </button>
    `,
    styleUrl: './notification-item.component.scss',
})
export class NotificationItemComponent {
    readonly notification = input.required<AppNotification>();
    /** Для «5 мин назад»; родитель обновляет при открытии панели */
    readonly now = input<Date>(new Date());

    readonly opened = output<void>();

    private readonly translate = injectTranslate();
    private readonly language = inject(LanguageStore);

    protected readonly actorName = computed(
        () => this.notification().actor?.username ?? this.translate('notifications.deletedActor'),
    );
    protected readonly time = computed(() =>
        formatRelativeTime(
            this.notification().createdAt,
            this.translate,
            this.language.lang(),
            this.now(),
        ),
    );
}
