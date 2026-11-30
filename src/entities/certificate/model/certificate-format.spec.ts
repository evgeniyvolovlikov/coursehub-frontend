import { describe, expect, it } from 'vitest';

import { Certificate } from '@shared/api/contracts';

import {
    certificateFileName,
    fitFontSize,
    formatCertificateDate,
    isCourseCompleted,
    linkedInAddToProfileUrl,
} from './certificate-format';

const certificate: Certificate = {
    code: 'ABCD-EFGH-JKMN',
    recipientName: 'Анна Ли',
    courseTitle: 'Современный Angular',
    courseSlug: 'modern-angular',
    lessonsCount: 172,
    issuedAt: '2026-10-23T10:00:00.000Z',
};

const NAME_FIT = { maxWidth: 900, maxSize: 64, minSize: 28, charWidth: 0.55 };

describe('certificate-format', () => {
    it('дата выдачи — на языке интерфейса, без сдвига часового пояса', () => {
        expect(formatCertificateDate('2026-10-23T23:30:00.000Z', 'ru')).toBe('23 октября 2026 г.');
        expect(formatCertificateDate('2026-10-23T10:00:00.000Z', 'en')).toBe('October 23, 2026');
        expect(formatCertificateDate('мусор', 'ru')).toBe('');
    });

    it('короткая строка — максимальный кегль', () => {
        expect(fitFontSize('Анна Ли', NAME_FIT)).toBe(64);
    });

    it('длинная строка уменьшается, но не меньше минимума', () => {
        // 42 символа: 900 / (42 × 0.55) ≈ 39
        expect(fitFontSize('Константин Константинопольский-Ярославский', NAME_FIT)).toBe(39);
        expect(fitFontSize('А'.repeat(500), NAME_FIT)).toBe(28);
    });

    it('пустая строка — максимальный кегль', () => {
        expect(fitFontSize('   ', NAME_FIT)).toBe(64);
    });

    it('ссылка LinkedIn с названием, датой, кодом и адресом проверки', () => {
        const url = new URL(
            linkedInAddToProfileUrl(certificate, 'https://ngalg.dev/certificates/ABCD-EFGH-JKMN'),
        );
        expect(url.origin + url.pathname).toBe('https://www.linkedin.com/profile/add');
        expect(url.searchParams.get('name')).toBe('Современный Angular');
        expect(url.searchParams.get('issueYear')).toBe('2026');
        expect(url.searchParams.get('issueMonth')).toBe('10');
        expect(url.searchParams.get('certId')).toBe('ABCD-EFGH-JKMN');
        expect(url.searchParams.get('certUrl')).toBe(
            'https://ngalg.dev/certificates/ABCD-EFGH-JKMN',
        );
    });

    it('имя файла содержит код', () => {
        expect(certificateFileName(certificate, 'png')).toBe(
            'ngalg-certificate-ABCD-EFGH-JKMN.png',
        );
    });

    it('курс пройден — только если уроки есть и все отмечены', () => {
        expect(isCourseCompleted(172, 172)).toBe(true);
        expect(isCourseCompleted(171, 172)).toBe(false);
        expect(isCourseCompleted(0, 0)).toBe(false);
    });
});
