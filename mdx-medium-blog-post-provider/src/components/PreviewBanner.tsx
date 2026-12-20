import Link from "next/link";
import { Eye } from "lucide-react";
import type { ArticleRecordType } from "@/utils/types";

// Request-time check (the article page is dynamic)
function isInFuture(iso: string | null | undefined): boolean {
    return Boolean(iso) && new Date(iso as string).getTime() > Date.now();
}

// Shown on articles opened through Draft Mode so the admin always knows they are previewing
export default function PreviewBanner({ article }: { article: ArticleRecordType }): React.JSX.Element {
    const isScheduled = isInFuture(article.publish_at);
    const status = article.published === false ? "Draft" : isScheduled ? "Scheduled" : "Published";
    const exitHref = `/api/preview/disable?redirect=${encodeURIComponent(`/dynamic/${encodeURIComponent(article.slug)}`)}`;

    return (
        <div role="status" className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-amber-400 px-4 py-2 text-sm font-medium text-black print:hidden">
            <span className="inline-flex items-center gap-1.5">
                <Eye className="h-4 w-4" aria-hidden="true" />
                Preview mode — {status}
                {isScheduled && article.publish_at && ` (goes live ${new Date(article.publish_at).toUTCString()})`}
            </span>
            <Link href={`/admin/articles/${encodeURIComponent(article.slug)}/edit`} className="underline">Edit</Link>
            <Link href={exitHref} prefetch={false} className="underline">Exit preview</Link>
        </div>
    );
}
