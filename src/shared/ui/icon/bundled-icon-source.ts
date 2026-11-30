import type { IconName } from './icon.types';

/** The ordinary browser build continues loading icons via HTTP. */
export const BUNDLED_ICON_SOURCE: ((name: IconName) => Promise<string>) | null = null;
