/** blob: — локальные превью (например, загрузка видео в админке) */
const ALWAYS_ALLOWED = new Set(['https:', 'blob:']);

/**
 * Абсолютная ссылка на видео или постер, если протокол разрешён, иначе null.
 * http: допускается, только если сама страница открыта по http (локальная разработка):
 * на https браузер всё равно заблокирует смешанный контент.
 */
export function toSafeMediaUrl(raw: string | null | undefined, baseUri: string): string | null {
    const value = raw?.trim();
    if (!value) return null;

    let url: URL;
    let base: URL;
    try {
        base = new URL(baseUri);
        url = new URL(value, base);
    } catch {
        return null;
    }

    if (ALWAYS_ALLOWED.has(url.protocol)) return url.href;
    if (url.protocol === 'http:' && base.protocol === 'http:') return url.href;
    return null;
}

const MEDIA_TYPES: readonly (readonly [extension: string, type: string])[] = [
    ['.m3u8', 'application/x-mpegURL'],
    ['.mpd', 'application/dash+xml'],
    ['.mp4', 'video/mp4'],
    ['.webm', 'video/webm'],
];

/**
 * MIME-тип по расширению. С типом video.js сразу выбирает HLS/DASH-движок,
 * без него — угадывает по ответу сервера и может ошибиться на ссылках с query-параметрами.
 */
export function mediaTypeOf(url: string): string | undefined {
    let pathname: string;
    try {
        pathname = new URL(url).pathname.toLowerCase();
    } catch {
        return undefined;
    }
    return MEDIA_TYPES.find(([extension]) => pathname.endsWith(extension))?.[1];
}
