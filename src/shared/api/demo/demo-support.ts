import * as z from 'zod';

import { UserProfile } from '../contracts/profile.contract';
import {
    AdminSupportTicket,
    SUPPORT_LIMITS,
    SupportCategorySchema,
    SupportTicketSchema,
} from '../contracts/support.contract';
import { DemoCourseData } from './demo-course-data';
import { DemoResult, conflict, denied, invalid, missing, ok, unauthorized } from './demo-result';
import { demoProfile } from './demo-session';

type StoredTicket = DemoCourseData['supportTickets'][number];
const CreateSchema = z.strictObject({
    category: SupportCategorySchema,
    subject: z
        .string()
        .trim()
        .min(SUPPORT_LIMITS.SUBJECT_MIN_LENGTH)
        .max(SUPPORT_LIMITS.SUBJECT_MAX_LENGTH),
    body: z.string().trim().min(SUPPORT_LIMITS.BODY_MIN_LENGTH).max(SUPPORT_LIMITS.BODY_MAX_LENGTH),
    locale: z.enum(['ru', 'en', 'zh']),
});
const ReplySchema = z.strictObject({
    reply: z.string().trim().min(1).max(SUPPORT_LIMITS.REPLY_MAX_LENGTH),
});
const users = (['student', 'author', 'admin'] as const).map(demoProfile);

export class DemoSupport {
    constructor(
        private readonly data: DemoCourseData,
        private readonly save: () => void,
    ) {}

    handle(
        method: string,
        path: string,
        body: unknown,
        user: UserProfile | null,
        query: URLSearchParams,
    ): DemoResult | null {
        if (!path.startsWith('/support/tickets')) return null;
        if (!user) return unauthorized();
        const tickets = this.data.supportTickets;
        const mine = tickets.filter((ticket) => ticket.userId === user.userId);
        if (method === 'GET' && path === '/support/tickets/me') {
            return ok(
                [...mine]
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                    .map((item) => SupportTicketSchema.parse(item)),
            );
        }
        if (method === 'POST' && path === '/support/tickets') {
            const input = CreateSchema.safeParse(body);
            if (!input.success) return invalid();
            if (
                mine.filter((ticket) => ticket.status === 'OPEN').length >=
                SUPPORT_LIMITS.MAX_OPEN_PER_USER
            ) {
                return conflict();
            }
            const id = crypto.randomUUID();
            const item: StoredTicket = {
                id,
                number: id.slice(0, 8),
                userId: user.userId,
                category: input.data.category,
                subject: input.data.subject,
                body: input.data.body,
                status: 'OPEN',
                reply: null,
                repliedAt: null,
                createdAt: new Date().toISOString(),
            };
            tickets.push(item);
            this.save();
            return ok(SupportTicketSchema.parse(item), 201);
        }
        if (user.role !== 'ADMIN') return denied();
        if (method === 'GET' && path === '/support/tickets') {
            const status = query.get('status');
            const counts = { OPEN: 0, ANSWERED: 0, CLOSED: 0 };
            for (const ticket of tickets) counts[ticket.status]++;
            return ok({
                counts,
                items: [...tickets]
                    .filter((ticket) => !status || ticket.status === status)
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                    .map((item) => this.adminView(item)),
            });
        }
        const match = /^\/support\/tickets\/([^/]+)\/(reply|close)$/.exec(path);
        if (method !== 'POST' || !match?.[1]) return missing();
        const item = tickets.find((ticket) => ticket.id === match[1]);
        if (!item) return missing();
        if (match[2] === 'close') {
            item.status = 'CLOSED';
            this.save();
            return ok(this.adminView(item));
        }
        if (item.status === 'CLOSED') return conflict();
        const parsed = ReplySchema.safeParse(body);
        if (!parsed.success) return invalid();
        item.reply = parsed.data.reply;
        item.repliedAt = new Date().toISOString();
        item.status = 'ANSWERED';
        this.save();
        return ok({ ticket: this.adminView(item), emailSent: false });
    }

    private adminView(item: StoredTicket): AdminSupportTicket {
        return {
            ...SupportTicketSchema.parse(item),
            author: {
                email: null,
                username: users.find((user) => user.userId === item.userId)?.username ?? null,
            },
        };
    }
}
