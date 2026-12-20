'use client';

import { Bookmark as BookmarkIcon, BookmarkCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useLocalStore } from '@/lib/localStore';
import { bookmarkStore, removeBookmarkRemote, saveBookmarksRemote } from '@/lib/bookmarkStore';

interface BookmarkButtonProps {
    slug: string;
    title: string;
    // Site-relative path of the article page
    path: string;
}

// Save-for-later toggle. Works for everyone through localStorage; for signed-in readers
// the change is mirrored to their Supabase reading list in the background.
export default function BookmarkButton({ slug, title, path }: BookmarkButtonProps): React.JSX.Element {
    const [bookmarks, updateBookmarks] = useLocalStore(bookmarkStore);
    const isSaved = bookmarks.some((bookmark) => bookmark.slug === slug);

    const toggle = (): void => {
        if (isSaved) {
            updateBookmarks((current) => current.filter((bookmark) => bookmark.slug !== slug));
            toast.success('Removed from your reading list');
            void removeBookmarkRemote(slug);
            return;
        }

        const bookmark = { slug, title, path, savedAt: new Date().toISOString() };
        updateBookmarks((current) => [bookmark, ...current.filter((entry) => entry.slug !== slug)]);
        toast.success('Saved to your reading list');
        void saveBookmarksRemote([bookmark]);
    };

    return (
        <Button
            variant="outline"
            size="sm"
            onClick={toggle}
            aria-pressed={isSaved}
            className="border-green-500/40 bg-green-50 text-green-700 hover:bg-green-100 hover:text-green-800 dark:bg-green-900/20 dark:text-green-300 dark:hover:bg-green-800/40 dark:hover:text-green-200 transition-colors text-xs w-full sm:w-auto"
            aria-label={isSaved ? 'Remove from reading list' : 'Save to reading list'}
        >
            {isSaved ? <BookmarkCheck className="h-4 w-4" aria-hidden="true" /> : <BookmarkIcon className="h-4 w-4" aria-hidden="true" />}
            {isSaved ? 'Saved' : 'Save'}
        </Button>
    );
}
