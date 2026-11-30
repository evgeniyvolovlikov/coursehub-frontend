import { FEATURES } from '@shared/config/features.config';
import { RouteBuilder } from '@shared/config/routes.config';
import { IconName } from '@shared/ui/icon';

export interface AccountNavItem {
    path: string;
    /** Ключ основного словаря */
    label: string;
    icon?: IconName;
    /** Видно только админу (страница закрыта и гвардом) */
    adminOnly?: boolean;
}

export const ACCOUNT_NAV_ITEMS: readonly AccountNavItem[] = [
    { path: RouteBuilder.ACCOUNT_OVERVIEW(), label: 'account.nav.profile', icon: 'person' },
    { path: RouteBuilder.ACCOUNT_LIBRARY(), label: 'marketplace.library', icon: 'list-check' },
    { path: RouteBuilder.ACCOUNT_COURSES(), label: 'marketplace.owned', icon: 'list-check' },
    {
        path: RouteBuilder.ACCOUNT_MODERATION(),
        label: 'marketplace.moderation',
        icon: 'list-check',
        adminOnly: true,
    },
    { path: RouteBuilder.ACCOUNT_SETTINGS(), label: 'account.nav.settings', icon: 'gear' },
    ...(FEATURES.support
        ? [
              {
                  path: RouteBuilder.ACCOUNT_SUPPORT(),
                  label: 'account.nav.support',
                  icon: 'comment',
              } satisfies AccountNavItem,
          ]
        : []),
    {
        path: RouteBuilder.ACCOUNT_ANALYTICS(),
        label: 'account.nav.analytics',
        icon: 'speedometer',
        adminOnly: true,
    },
    // Рассылка выключена на старте (FEATURES.newsletter): пункта нет, как и маршрута
    ...(FEATURES.newsletter
        ? [
              {
                  path: RouteBuilder.ACCOUNT_NEWSLETTER(),
                  label: 'account.nav.newsletter',
                  icon: 'envelope',
                  adminOnly: true,
              } satisfies AccountNavItem,
          ]
        : []),
    ...(FEATURES.support
        ? [
              {
                  path: RouteBuilder.ACCOUNT_SUPPORT_INBOX(),
                  label: 'account.nav.supportInbox',
                  icon: 'list-check',
                  adminOnly: true,
              } satisfies AccountNavItem,
          ]
        : []),
] as const;
