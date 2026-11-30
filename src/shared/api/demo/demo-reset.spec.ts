import { describe, expect, it } from 'vitest';

import { resetDemoStorage } from './demo-reset';

describe('resetDemoStorage', () => {
    it('removes only demo keys', () => {
        const storage = localStorage;
        const demo = 'coursehub.demo.reset-test';
        const other = 'another-app.reset-test';
        storage.setItem(demo, 'value');
        storage.setItem(other, 'keep');
        try {
            resetDemoStorage(storage);
            expect(storage.getItem(demo)).toBeNull();
            expect(storage.getItem(other)).toBe('keep');
        } finally {
            storage.removeItem(other);
        }
    });
});
