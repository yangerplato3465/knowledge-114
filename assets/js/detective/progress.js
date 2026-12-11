export function openCaseProgress(gameId, getStorage = () => window.localStorage) {
    const key = `detective.progress.${gameId}`;
    let storage;
    let progress = null;
    let previous = null;
    let writable = false;
    try {
        storage = getStorage();
        previous = storage.getItem(key);
        progress = JSON.parse(previous ?? 'null');
        writable = true;
    } catch {
        // A failed read must not be followed by an automatic overwrite.
    }

    return {
        progress,
        save(snapshot) {
            if (!writable) return false;
            try {
                if (storage.getItem(key) !== previous) return false;
                const next = JSON.stringify(snapshot);
                storage.setItem(key, next);
                previous = next;
                return true;
            } catch {
                return false;
            }
        },
        clear() {
            try {
                storage?.removeItem(key);
                return true;
            } catch {
                return false;
            }
        },
    };
}
