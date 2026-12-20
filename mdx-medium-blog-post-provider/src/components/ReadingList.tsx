'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BookmarkX, Cloud, CloudOff } from 'lucide-react';
import { toast } from 'sonner';
import { useLocalStore } from '@/lib/localStore';
import { bookmarkStore, fetchRemoteBookmarks, removeBookmarkRemote, saveBookmarksRemote } from '@/lib/bookmarkStore';
import type { Bookmark } from '@/utils/types/BookmarkType';

type SyncState = 'checking' | 'synced' | 'local-only';

function mergeBookmarks(local: Bookmark[], remote: Bookmark[]): Bookmark[] {
    const bySlug = new Map<string, Bookmark>();
    for (const bookmark of [...remote, ...local]) {
        const existing = bySlug.get(bookmark.slug);
        if (!existing || existing.savedAt < bookmark.savedAt) bySlug.set(bookmark.slug, bookmark);
    }
    return [...bySlug.values()].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

function formatSavedAt(value: string): string {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
        ? value
        : parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Reading list: localStorage bookmarks, merged two-way with the signed-in reader's Supabase list
export default function ReadingList(): React.JSX.Element {
    const [bookmarks, updateBookmarks] = useLocalStore(bookmarkStore);
    const [syncState, setSyncState] = useState<SyncState>('checking');

    // On load: pull the remote list, merge it into this browser, push anything only stored locally
    useEffect(() => {
        let cancelled = false;

        void fetchRemoteBookmarks().then(async (remote) => {
            if (cancelled) return;

            if (remote === null) {
                setSyncState('local-only');
                return;
            }

            const local = bookmarkStore.read();
            const remoteSlugs = new Set(remote.map((bookmark) => bookmark.slug));
            const localOnly = local.filter((bookmark) => !remoteSlugs.has(bookmark.slug));

            updateBookmarks((current) => mergeBookmarks(current, remote));

            const result = localOnly.length > 0 ? await saveBookmarksRemote(localOnly) : 'synced';
            if (!cancelled) setSyncState(result === 'synced' ? 'synced' : 'local-only');
        });

        return () => {
            cancelled = true;
        };
    }, [updateBookmarks]);

    const remove = (slug: string): void => {
        updateBookmarks((current) => current.filter((bookmark) => bookmark.slug !== slug));
        void removeBookmarkRemote(slug).then((result) => {
            if (result === 'failed') toast.error('Removed here, but could not update your synced list.');
        });
    };

    return (
        <div>
            <p className="mb-6 flex items-center justify-center gap-2 text-xs sm:text-sm text-green-600/80 dark:text-green-400/80" role="status">
                {syncState === 'synced' && (<><Cloud className="h-4 w-4" aria-hidden="true" /> Synced to your account</>)}
                {syncState === 'local-only' && (
                    <>
                        <CloudOff className="h-4 w-4" aria-hidden="true" />
                        Saved in this browser only —{' '}
                        <Link href="/login?next=/reading-list" className="underline hover:no-underline">sign in</Link> to sync across devices
                    </>
                )}
                {syncState === 'checking' && 'Checking for synced bookmarks…'}
            </p>

            {bookmarks.length === 0 ? (
                <div className="glass-card p-6 sm:p-8 text-center">
                    <p className="text-sm sm:text-base text-green-800/70 dark:text-green-200/80">
                        Your reading list is empty. Use the <strong>Save</strong> button on any article to keep it for later.
                    </p>
                </div>
            ) : (
                <ul className="flex flex-col gap-4">
                    {bookmarks.map((bookmark) => (
                        <li key={bookmark.slug} className="glass-card flex items-center justify-between gap-4 p-4 sm:p-5">
                            <div className="min-w-0">
                                <Link href={bookmark.path} className="block truncate text-base sm:text-lg font-semibold text-green-700 dark:text-green-300 hover:underline">
                                    {bookmark.title}
                                </Link>
                                <p className="text-xs text-green-600/70 dark:text-green-400/70">Saved {formatSavedAt(bookmark.savedAt)}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => remove(bookmark.slug)}
                                className="shrink-0 rounded-md p-2 text-green-700 hover:bg-green-100 dark:text-green-300 dark:hover:bg-green-900/40"
                                aria-label={`Remove ${bookmark.title} from reading list`}
                            >
                                <BookmarkX className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
