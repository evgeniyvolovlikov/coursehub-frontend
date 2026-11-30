import type { SupportCategory, SupportStatus, SupportTicket } from '@shared/api/contracts';

/** Категория обращения — ключ словаря */
export const SUPPORT_CATEGORY_LABEL_KEY: Readonly<Record<SupportCategory, string>> = {
    QUESTION: 'support.category.QUESTION',
    BUG: 'support.category.BUG',
    ACCOUNT: 'support.category.ACCOUNT',
    OTHER: 'support.category.OTHER',
};

/** Статус обращения — ключ словаря */
export const SUPPORT_STATUS_LABEL_KEY: Readonly<Record<SupportStatus, string>> = {
    OPEN: 'support.status.OPEN',
    ANSWERED: 'support.status.ANSWERED',
    CLOSED: 'support.status.CLOSED',
};

/** Сколько обращений ждут ответа: на лимит MAX_OPEN_PER_USER */
export function countOpenTickets(tickets: readonly Pick<SupportTicket, 'status'>[]): number {
    return tickets.filter((ticket) => ticket.status === 'OPEN').length;
}

const DATE_TIME: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
};

/** «27 окт. 2026 г., 18:30» в формате языка интерфейса */
export function formatSupportDate(iso: string, lang: string): string {
    return new Intl.DateTimeFormat(lang, DATE_TIME).format(new Date(iso));
}
