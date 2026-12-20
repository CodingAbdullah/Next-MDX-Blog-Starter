'use client';

import { createLocalStore } from '@/lib/localStore';
import { BOOKMARK_STORAGE_KEY, bookmarkSchema, type Bookmark, type BookmarksApiResponse } from '@/utils/types/BookmarkType';

// The browser's reading list — always the source of truth for signed-out readers,
// mirrored to Supabase (via /api/bookmarks) when the reader is signed in.
export const bookmarkStore = createLocalStore<Bookmark[]>(
    BOOKMARK_STORAGE_KEY,
    (raw: unknown): Bookmark[] => {
        if (!Array.isArray(raw)) return [];
        return raw.flatMap((entry: unknown) => {
            const parsed = bookmarkSchema.safeParse(entry);
            return parsed.success ? [parsed.data] : [];
        });
    },
    []
);

export type RemoteResult = 'synced' | 'signed-out' | 'failed';

async function callBookmarksApi(method: 'POST' | 'DELETE', body: unknown): Promise<RemoteResult> {
    try {
        const res = await fetch('/api/bookmarks', {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        if (res.status === 401) return 'signed-out';
        return res.ok ? 'synced' : 'failed';
    } catch {
        return 'failed';
    }
}

export function saveBookmarksRemote(bookmarks: Bookmark[]): Promise<RemoteResult> {
    return callBookmarksApi('POST', { bookmarks });
}

export function removeBookmarkRemote(slug: string): Promise<RemoteResult> {
    return callBookmarksApi('DELETE', { slug });
}

// null when signed out (or the request failed)
export async function fetchRemoteBookmarks(): Promise<Bookmark[] | null> {
    try {
        const res = await fetch('/api/bookmarks', { cache: 'no-store' });
        if (!res.ok) return null;
        const data = (await res.json()) as BookmarksApiResponse;
        return data.ok && 'bookmarks' in data ? data.bookmarks : null;
    } catch {
        return null;
    }
}
