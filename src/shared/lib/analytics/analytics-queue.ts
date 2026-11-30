import { ANALYTICS_MAX_BATCH, AnalyticsEventDto } from '../../api/contracts';

export type SendAnalytics = (events: AnalyticsEventDto[], keepalive: boolean) => void;

/**
 * Очередь событий: копит и отдаёт пачками до 20 — один запрос вместо десятка.
 * Чистая логика без таймеров и HTTP: когда сбрасывать, решает сервис.
 * Переполнение (сеть лежит, вкладка висит часами) — старые события отбрасываются.
 */
export class AnalyticsQueue {
    private readonly items: AnalyticsEventDto[] = [];

    constructor(
        private readonly send: SendAnalytics,
        private readonly capacity = ANALYTICS_MAX_BATCH * 5,
    ) {}

    get size(): number {
        return this.items.length;
    }

    /** true — набралась полная пачка, её пора отправить */
    push(event: AnalyticsEventDto): boolean {
        this.items.push(event);
        if (this.items.length > this.capacity)
            this.items.splice(0, this.items.length - this.capacity);
        return this.items.length >= ANALYTICS_MAX_BATCH;
    }

    flush(keepalive: boolean): void {
        while (this.items.length > 0) {
            this.send(this.items.splice(0, ANALYTICS_MAX_BATCH), keepalive);
        }
    }
}

/** Do Not Track и Global Privacy Control — уважаем: ничего не собираем */
export function isTrackingDisabled(nav: Navigator | undefined): boolean {
    if (!nav) return true;
    const gpc = (nav as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
    return gpc === true || nav.doNotTrack === '1';
}

/** Путь из URL роутера: без query и hash — в query бывают токены и коды */
export function pagePath(url: string): string {
    const path = url.split(/[?#]/)[0] ?? '/';
    return path.length > 0 ? path : '/';
}
