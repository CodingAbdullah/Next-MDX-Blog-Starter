'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { deleteArticleAction, setPublishedAction } from '@/app/admin/actions';

// Row actions on the admin dashboard: edit, preview, history, publish toggle, delete
export default function AdminArticleActions({ slug, title, published }: { slug: string; title: string; published: boolean }): React.JSX.Element {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const encoded = encodeURIComponent(slug);
    const linkClass = 'text-green-700 dark:text-green-300 hover:underline';

    const togglePublished = (): void => {
        startTransition(async () => {
            const result = await setPublishedAction(slug, !published);
            if (result.ok) {
                toast.success(published ? `"${title}" moved to drafts` : `"${title}" published`);
                router.refresh();
            } else {
                toast.error(result.message);
            }
        });
    };

    const remove = (): void => {
        if (!window.confirm(`Delete "${title}"? A copy is kept in version history and can be restored.`)) return;

        startTransition(async () => {
            const result = await deleteArticleAction(slug);
            if (result.ok) {
                toast.success(`"${title}" deleted`);
                router.refresh();
            } else {
                toast.error(result.message);
            }
        });
    };

    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 whitespace-nowrap" aria-busy={isPending}>
            <Link href={`/admin/articles/${encoded}/edit`} className={linkClass}>Edit</Link>
            <a href={`/api/preview/${encoded}`} className={linkClass}>Preview</a>
            <Link href={`/admin/articles/${encoded}/history`} className={linkClass}>History</Link>
            <button type="button" onClick={togglePublished} disabled={isPending} className={`${linkClass} disabled:opacity-50`}>
                {published ? 'Unpublish' : 'Publish'}
            </button>
            <button type="button" onClick={remove} disabled={isPending} className="text-red-600 hover:underline disabled:opacity-50 dark:text-red-400">
                Delete
            </button>
        </div>
    );
}
