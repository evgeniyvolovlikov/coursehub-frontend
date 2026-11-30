import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    NotificationPage,
    NotificationPageSchema,
    UnreadNotificationsCount,
    UnreadNotificationsCountSchema,
} from '@shared/api/contracts';

/** notifications.controller.ts: всё только вошедшим, отметки идемпотентны */
@Injectable({ providedIn: 'root' })
export class NotificationApiService extends BaseApiService {
    list(cursor: string | null): Observable<NotificationPage> {
        return this.get(ApiPaths.NOTIFICATIONS.ROOT, NotificationPageSchema, { cursor });
    }

    unreadCount(): Observable<UnreadNotificationsCount> {
        return this.get(ApiPaths.NOTIFICATIONS.UNREAD_COUNT, UnreadNotificationsCountSchema);
    }

    markRead(id: string): Observable<UnreadNotificationsCount> {
        return this.post(ApiPaths.NOTIFICATIONS.READ(id), {}, UnreadNotificationsCountSchema);
    }

    markAllRead(): Observable<UnreadNotificationsCount> {
        return this.post(ApiPaths.NOTIFICATIONS.READ_ALL, {}, UnreadNotificationsCountSchema);
    }
}
