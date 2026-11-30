import { describe, expect, it } from 'vitest';

import { FEATURES } from '@shared/config/features.config';
import { RouteBuilder } from '@shared/config/routes.config';

import { ACCOUNT_NAV_ITEMS } from './account-navigation.config';

const hasItem = (path: string): boolean => ACCOUNT_NAV_ITEMS.some((item) => item.path === path);

describe('ACCOUNT_NAV_ITEMS', () => {
    it('пункт «Рассылка» есть только при включённой рассылке', () => {
        expect(hasItem(RouteBuilder.ACCOUNT_NEWSLETTER())).toBe(FEATURES.newsletter);
    });

    it('пункты «Поддержка» и «Обращения» есть только при включённой поддержке', () => {
        expect(hasItem(RouteBuilder.ACCOUNT_SUPPORT())).toBe(FEATURES.support);
        expect(hasItem(RouteBuilder.ACCOUNT_SUPPORT_INBOX())).toBe(FEATURES.support);
    });

    it('профиль и настройки есть всегда', () => {
        expect(hasItem(RouteBuilder.ACCOUNT_OVERVIEW())).toBe(true);
        expect(hasItem(RouteBuilder.ACCOUNT_SETTINGS())).toBe(true);
    });

    it('собственные курсы доступны обычному пользователю', () => {
        const item = ACCOUNT_NAV_ITEMS.find((nav) => nav.path === RouteBuilder.ACCOUNT_COURSES());
        expect(item).toBeDefined();
        expect(item?.adminOnly).not.toBe(true);
    });

    it('очередь модерации доступна только администратору', () => {
        const item = ACCOUNT_NAV_ITEMS.find(
            (nav) => nav.path === RouteBuilder.ACCOUNT_MODERATION(),
        );
        expect(item?.adminOnly).toBe(true);
    });

    it('пути пунктов уникальны', () => {
        const paths = ACCOUNT_NAV_ITEMS.map((item) => item.path);
        expect(new Set(paths).size).toBe(paths.length);
    });
});
