import { Injectable } from '@angular/core';

import { Observable } from 'rxjs';
import * as z from 'zod';

import { ApiPaths } from '@shared/api/api.paths';
import { BaseApiService } from '@shared/api/base-api.service';
import {
    type AdminSupportTicket,
    AdminSupportTicketSchema,
    type CreateSupportTicketDto,
    type SupportReplyResult,
    SupportReplyResultSchema,
    type SupportStatus,
    type SupportTicket,
    type SupportTicketPage,
    SupportTicketPageSchema,
    SupportTicketSchema,
} from '@shared/api/contracts';

const SupportTicketListSchema = z.array(SupportTicketSchema);

/** Обращения в поддержку (support.controller.ts бекенда) */
@Injectable({ providedIn: 'root' })
export class SupportApiService extends BaseApiService {
    /** Новое обращение: сохраняется и уходит письмом в поддержку */
    create(dto: CreateSupportTicketDto): Observable<SupportTicket> {
        return this.post(ApiPaths.SUPPORT.TICKETS, dto, SupportTicketSchema);
    }

    /** Свои обращения с ответами, новые сверху */
    mine(): Observable<SupportTicket[]> {
        return this.get(ApiPaths.SUPPORT.MINE, SupportTicketListSchema);
    }

    /* ---------- Админ ---------- */

    /** Очередь: status null — все; плюс счётчики по статусам */
    list(status: SupportStatus | null): Observable<SupportTicketPage> {
        return this.get(
            ApiPaths.SUPPORT.TICKETS,
            SupportTicketPageSchema,
            status ? { status } : undefined,
        );
    }

    reply(id: string, reply: string): Observable<SupportReplyResult> {
        return this.post(ApiPaths.SUPPORT.REPLY(id), { reply }, SupportReplyResultSchema);
    }

    close(id: string): Observable<AdminSupportTicket> {
        return this.post(ApiPaths.SUPPORT.CLOSE(id), {}, AdminSupportTicketSchema);
    }
}
