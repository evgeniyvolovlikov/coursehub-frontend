import { describe, expect, it } from 'vitest';

import { FEATURES } from '@shared/config/features.config';
import {
    LEGAL_DOC_IDS,
    type LegalOperator,
    OPERATOR,
    hasLegalPlaceholders,
} from '@shared/config/legal.config';

import { legalDocument } from './legal-documents';

const filled: LegalOperator = {
    name: 'ИП Иванов Иван Иванович',
    status: 'индивидуальный предприниматель',
    inn: '771234567890',
    ogrnip: '321774600000000',
    postalAddress: '101000, Москва, а/я 1',
    email: 'privacy@example.com',
    siteUrl: 'https://example.com',
    hosting: 'Timeweb Cloud, Москва',
};

describe('legal-documents', () => {
    it.each(LEGAL_DOC_IDS)(
        '%s: есть заголовок, описание, дата редакции и данные оператора',
        (id) => {
            const doc = legalDocument(id, filled);
            expect(doc.title.length > 10).toBe(true);
            expect(doc.description.length > 20).toBe(true);
            expect(doc.markdown).toContain('Редакция от');
            expect(doc.markdown).toContain(filled.siteUrl);
        },
    );

    it('документы с реквизитами называют оператора и почту для обращений', () => {
        for (const id of ['privacy', 'consent', 'terms'] as const) {
            const md = legalDocument(id, filled).markdown;
            expect(md).toContain('ИП Иванов Иван Иванович');
            expect(md).toContain('privacy@example.com');
        }
    });

    it('почта пользователей не собирается: её нет в перечне данных политики и согласия', () => {
        for (const id of ['privacy', 'consent'] as const) {
            const md = legalDocument(id, filled).markdown;
            expect(md).not.toContain('Сайту: адрес электронной почты');
            expect(md).not.toContain('персональных данных:** адрес электронной почты');
            expect(md).toContain('идентификатор аккаунта');
        }
        expect(legalDocument('privacy', filled).markdown).toContain(
            'Адрес электронной почты Сайт не запрашивает и не хранит',
        );
    });

    it('ОГРНИП не печатается, если его нет (физлицо, самозанятый)', () => {
        const md = legalDocument('privacy', { ...filled, ogrnip: '' }).markdown;
        expect(md.includes('ОГРНИП')).toBe(false);
    });

    it('ссылки между документами ведут на страницы /legal/*', () => {
        const links = LEGAL_DOC_IDS.flatMap((id) =>
            [...legalDocument(id, filled).markdown.matchAll(/\]\((\/[^)]+)\)/g)].map((m) => m[1]),
        );
        expect(links.length > 0).toBe(true);
        for (const href of links) {
            expect(LEGAL_DOC_IDS.some((id) => href === `/legal/${id}`)).toBe(true);
        }
    });

    it('сроки совпадают с конфигурацией бэкенда: сессия 7 дней, статистика 180 дней', () => {
        const privacy = legalDocument('privacy', filled).markdown;
        expect(privacy).toContain('7 дней');
        expect(privacy).toContain('180 дней');
    });

    it('не обещают того, чего на сайте нет: вход только через Яндекс ID', () => {
        const all = LEGAL_DOC_IDS.map((id) => legalDocument(id, filled).markdown).join('\n');
        expect(/GitHub|Google/.test(all)).toBe(false);
        expect(all).toContain('Яндекс ID');
        // Документы описывают отзывы с премодерацией и не описывают комментарии и
        // сертификаты. Включили другую функцию — обновите документы и этот тест
        expect(FEATURES.reviews).toBe(true);
        expect(FEATURES.comments || FEATURES.certificates || FEATURES.newsletter).toBe(false);
    });

    it('отзывы: премодерация, отдельное согласие на распространение (ст. 10.1) и удаление', () => {
        const publication = legalDocument('publication', filled).markdown;
        expect(publication).toContain('ст. 10.1');
        expect(publication).toContain('3 рабочих дней');
        expect(publication).toContain('privacy@example.com');

        const terms = legalDocument('terms', filled).markdown;
        expect(terms).toContain('до публикации проверяет модератор');

        const privacy = legalDocument('privacy', filled).markdown;
        expect(privacy).toContain('Удаление отзыва');
        expect(privacy).toContain('/legal/publication');
    });

    it('условия разрешают публиковать учебный проект', () => {
        const md = legalDocument('terms', filled).markdown;
        expect(md).toContain('Код учебного проекта');
        expect(md).toContain('резюме');
    });

    it('согласие оформлено отдельным документом (ч. 1 ст. 9 152-ФЗ) и объясняет отзыв', () => {
        const md = legalDocument('consent', filled).markdown;
        expect(md).toContain('ч. 1 ст. 9');
        expect(md).toContain('Отзыв согласия');
        expect(md).toContain('Удалить аккаунт');
    });

    it('пока реквизиты не заполнены, проверка находит [поля]', () => {
        expect(hasLegalPlaceholders(OPERATOR)).toBe(true);
        expect(hasLegalPlaceholders(filled)).toBe(false);
    });
});
