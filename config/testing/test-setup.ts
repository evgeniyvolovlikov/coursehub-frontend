import { afterEach, vi } from 'vitest';

/**
 * Глобальная гигиена между тестами (angular.json → setupFiles).
 * Без этого тест, включивший fake timers или замокавший console, ломал бы соседние —
 * а такие падения зависят от порядка запуска и плохо воспроизводятся.
 */
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});
