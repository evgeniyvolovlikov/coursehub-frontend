import * as z from 'zod';

import {
    DemoAccount,
    DemoAccountSchema,
    UserProfile,
    UserProfileSchema,
} from '../contracts/profile.contract';

export const DEMO_SESSION_KEY = 'coursehub.demo.session.v1';
export const DEMO_ACCESS_TTL_MS = 15 * 60 * 1000;
export const DEMO_REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const SessionSchema = z.object({
    account: DemoAccountSchema,
    accessUntil: z.number().int().nonnegative(),
    refreshUntil: z.number().int().nonnegative(),
});

type Session = z.infer<typeof SessionSchema>;
type SessionStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const accountNumber: Record<DemoAccount, number> = { student: 1, author: 2, admin: 3 };
const date = '2026-01-01T00:00:00.000Z';

export function demoProfile(account: DemoAccount): UserProfile {
    const number = accountNumber[account];
    return UserProfileSchema.parse({
        id: `00000000-0000-4000-8000-00000000000${number + 3}`,
        userId: `00000000-0000-4000-8000-00000000000${number}`,
        username: `demo_${account}`,
        firstName: null,
        lastName: null,
        avatarUrl: null,
        bio: null,
        role: account === 'admin' ? 'ADMIN' : 'USER',
        accounts: [],
        createdAt: date,
        updatedAt: date,
    });
}

/** Только синтетическое состояние, не JWT и не реальная граница безопасности. */
export class DemoSession {
    private session: Session | null;

    constructor(
        private readonly storage: SessionStorage | null,
        private readonly now: () => number = Date.now,
    ) {
        this.session = this.read();
    }

    login(account: DemoAccount): void {
        const now = this.now();
        this.save({
            account,
            accessUntil: now + DEMO_ACCESS_TTL_MS,
            refreshUntil: now + DEMO_REFRESH_TTL_MS,
        });
    }

    profile(): UserProfile | null {
        return this.session && this.session.accessUntil > this.now()
            ? demoProfile(this.session.account)
            : null;
    }

    refresh(): boolean {
        if (!this.session || this.session.refreshUntil <= this.now()) {
            this.logout();
            return false;
        }
        this.login(this.session.account);
        return true;
    }

    logout(): void {
        this.session = null;
        try {
            this.storage?.removeItem(DEMO_SESSION_KEY);
        } catch {
            // Хранилище может быть недоступно в приватном режиме.
        }
    }

    private read(): Session | null {
        try {
            const raw = this.storage?.getItem(DEMO_SESSION_KEY);
            const parsed = SessionSchema.safeParse(raw ? JSON.parse(raw) : null);
            return parsed.success && parsed.data.refreshUntil > this.now() ? parsed.data : null;
        } catch {
            return null;
        }
    }

    private save(session: Session): void {
        this.session = session;
        try {
            this.storage?.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
        } catch {
            // Без localStorage сессия работает до перезагрузки.
        }
    }
}
