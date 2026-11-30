import { describe, expect, it } from 'vitest';

import { EnvironmentSchema } from './environment.config';

describe('environment demo mode', () => {
    const base = { production: true, apiUrl: '/api' };

    it('keeps existing environments compatible', () => {
        expect(EnvironmentSchema.parse(base).demoMode).toBeUndefined();
    });

    it('allows an optimized demo build', () => {
        expect(EnvironmentSchema.parse({ ...base, demoMode: true }).demoMode).toBe(true);
    });

    it('rejects string flags', () => {
        expect(EnvironmentSchema.safeParse({ ...base, demoMode: 'false' }).success).toBe(false);
    });
});
