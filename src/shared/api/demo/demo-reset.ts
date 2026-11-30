/** Delete only the local demo namespace, never all origin storage. */
export function resetDemoStorage(storage: Storage): void {
    for (let index = storage.length - 1; index >= 0; index--) {
        const key = storage.key(index);
        if (key?.startsWith('coursehub.demo.')) storage.removeItem(key);
    }
}
