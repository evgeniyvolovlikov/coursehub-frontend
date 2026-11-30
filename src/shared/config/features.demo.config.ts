import type { FeatureFlags } from './features.types';

export type { FeatureFlags } from './features.types';

/** Enable demo features only when their local HTTP contracts are implemented. */
export const FEATURES: FeatureFlags = {
    newsletter: true,
    certificates: true,
    reviews: true,
    comments: true,
    support: true,
    contentEditor: true,
};
