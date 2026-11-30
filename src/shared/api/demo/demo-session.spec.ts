import { describe, expect, it } from 'vitest';

import {
    DEMO_ACCESS_TTL_MS,
    DEMO_REFRESH_TTL_MS,
    DEMO_SESSION_KEY,
    DemoSession,
} from './demo-session';

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
    const values = new Map<string, string>();
    return {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => {
            values.set(key, value);
        },
        removeItem: (key) => {
            values.delete(key);
        },
    };
}

describe('DemoSession', () => {
    it('uses backend roles and separate student and author identities', () => {
        const session = new DemoSession(null);
        session.login('student');
        const student = session.profile();
        session.login('author');
        expect(session.profile()?.role).toBe('USER');
        expect(student?.role).toBe('USER');
        expect(session.profile()?.userId).not.toBe(student?.userId);
        session.login('admin');
        expect(session.profile()?.role).toBe('ADMIN');
    });

    it('restores session and clears it on logout', () => {
        const storage = memoryStorage();
        new DemoSession(storage).login('student');
        const restored = new DemoSession(storage);
        expect(restored.profile()?.username).toBe('demo_student');
        restored.logout();
        expect(new DemoSession(storage).profile()).toBeNull();
    });

    it('refreshes expired access but refuses an expired refresh session', () => {
        let now = 1000;
        const session = new DemoSession(null, () => now);
        session.login('author');
        now += DEMO_ACCESS_TTL_MS;
        expect(session.profile()).toBeNull();
        expect(session.refresh()).toBe(true);
        expect(session.profile()?.username).toBe('demo_author');
        now += DEMO_REFRESH_TTL_MS;
        expect(session.refresh()).toBe(false);
        expect(session.profile()).toBeNull();
    });

    it('ignores corrupt persisted data', () => {
        const storage = memoryStorage();
        storage.setItem(DEMO_SESSION_KEY, 'invalid-json');
        expect(new DemoSession(storage).profile()).toBeNull();
        storage.setItem(DEMO_SESSION_KEY, JSON.stringify({ account: 'unknown' }));
        expect(new DemoSession(storage).profile()).toBeNull();
    });
});
