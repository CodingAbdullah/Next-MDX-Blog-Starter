'use client';

import { useCallback, useSyncExternalStore } from 'react';

// A typed, cross-tab-synchronised JSON value in localStorage, read with useSyncExternalStore
// so server and first client render agree (server snapshot = fallback) without hydration mismatches.
export interface LocalStore<T> {
    read: () => T;
    write: (value: T) => void;
    subscribe: (onChange: () => void) => () => void;
    fallback: T;
}

const LOCAL_CHANGE_EVENT = 'local-store-change';

export function createLocalStore<T>(key: string, parse: (raw: unknown) => T, fallback: T): LocalStore<T> {
    // Cache by raw string so getSnapshot returns a stable reference between renders
    let cachedRaw: string | null = null;
    let cachedValue: T = fallback;

    const read = (): T => {
        let raw: string | null = null;

        try {
            raw = window.localStorage.getItem(key);
        } catch {
            return fallback;
        }

        if (raw === cachedRaw) {
            return cachedValue;
        }

        cachedRaw = raw;

        try {
            cachedValue = raw === null ? fallback : parse(JSON.parse(raw));
        } catch {
            cachedValue = fallback;
        }

        return cachedValue;
    };

    const write = (value: T): void => {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch {
            // Storage full or blocked — the change still applies until reload
            cachedRaw = JSON.stringify(value);
            cachedValue = value;
        }

        window.dispatchEvent(new CustomEvent(LOCAL_CHANGE_EVENT, { detail: key }));
    };

    const subscribe = (onChange: () => void): (() => void) => {
        const onStorage = (event: StorageEvent): void => {
            if (event.key === key) onChange();
        };
        const onLocal = (event: Event): void => {
            if ((event as CustomEvent<string>).detail === key) onChange();
        };

        window.addEventListener('storage', onStorage);
        window.addEventListener(LOCAL_CHANGE_EVENT, onLocal);

        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(LOCAL_CHANGE_EVENT, onLocal);
        };
    };

    return { read, write, subscribe, fallback };
}

export function useLocalStore<T>(store: LocalStore<T>): [T, (updater: (current: T) => T) => void] {
    const value = useSyncExternalStore(store.subscribe, store.read, () => store.fallback);

    const update = useCallback(
        (updater: (current: T) => T): void => {
            store.write(updater(store.read()));
        },
        [store]
    );

    return [value, update];
}
