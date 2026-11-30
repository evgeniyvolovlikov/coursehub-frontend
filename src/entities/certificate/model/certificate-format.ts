import { Certificate } from '@shared/api/contracts';

/** Кто выдаёт сертификат — подпись на документе и organizationName для LinkedIn */
export const CERTIFICATE_ISSUER = 'ngalg';

/** «23 октября 2026» — дата выдачи на языке интерфейса (zh → zh-CN) */
export function formatCertificateDate(iso: string, locale: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(date);
}

export interface FitTextOptions {
    /** Ширина строки в единицах viewBox */
    maxWidth: number;
    maxSize: number;
    minSize: number;
    /** Средняя ширина символа в долях кегля (≈0.55 для антиквы, 0.6 для гротеска) */
    charWidth: number;
}

/**
 * Кегль, при котором строка влезает в ширину: SVG-текст не переносится, а имя
 * и название курса бывают длинными. Оценка по числу символов — без замеров DOM,
 * поэтому одинаково и на странице, и при выгрузке в PNG.
 */
export function fitFontSize(text: string, options: FitTextOptions): number {
    const length = [...text.trim()].length;
    if (length === 0) return options.maxSize;
    const fitting = options.maxWidth / (length * options.charWidth);
    return Math.round(Math.min(options.maxSize, Math.max(options.minSize, fitting)));
}

/**
 * «Добавить в профиль» LinkedIn: форма раздела «Лицензии и сертификаты» с заполненными
 * полями. Параметры — из документации LinkedIn Add to Profile.
 */
export function linkedInAddToProfileUrl(certificate: Certificate, pageUrl: string): string {
    const issued = new Date(certificate.issuedAt);
    const params = new URLSearchParams({
        startTask: 'CERTIFICATION_NAME',
        name: certificate.courseTitle,
        organizationName: CERTIFICATE_ISSUER,
        issueYear: String(issued.getUTCFullYear()),
        issueMonth: String(issued.getUTCMonth() + 1),
        certUrl: pageUrl,
        certId: certificate.code,
    });
    return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

/** ngalg-certificate-ABCD-EFGH-JKMN.png */
export function certificateFileName(certificate: Pick<Certificate, 'code'>, ext: string): string {
    return `${CERTIFICATE_ISSUER}-certificate-${certificate.code}.${ext}`;
}

/** Прогресс «пройдено всё»: пустой курс пройденным не считается — как на сервере */
export function isCourseCompleted(completed: number, total: number): boolean {
    return total > 0 && completed >= total;
}
