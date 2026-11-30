import type { TranslateFn } from '../../i18n';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const DAY_MONTH: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
const DAY_MONTH_YEAR: Intl.DateTimeFormatOptions = { ...DAY_MONTH, year: 'numeric' };

/**
 * Время события для лент (комментарии, уведомления): «только что», «5 мин назад»,
 * «3 ч назад», «вчера» — из словаря; старше — дата в формате языка интерфейса
 * («12 окт.», «Oct 12», «10月12日»), с годом, если он не текущий. Часовой пояс — браузера.
 */
export function formatRelativeTime(
    iso: string,
    translate: TranslateFn,
    lang: string,
    now: Date = new Date(),
): string {
    const date = new Date(iso);
    const diff = now.getTime() - date.getTime();
    if (Number.isNaN(diff)) return '';
    if (diff < MINUTE) return translate('time.justNow');
    if (diff < HOUR) return translate('time.minutesAgo', { n: Math.floor(diff / MINUTE) });
    if (diff < DAY) return translate('time.hoursAgo', { n: Math.floor(diff / HOUR) });
    if (diff < 2 * DAY) return translate('time.yesterday');

    const options = date.getFullYear() === now.getFullYear() ? DAY_MONTH : DAY_MONTH_YEAR;
    return new Intl.DateTimeFormat(lang, options).format(date);
}
