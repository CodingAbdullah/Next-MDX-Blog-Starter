import Link from "next/link";
import { requireAdmin } from "@/utils/functions/auth";
import RestoreVersionButton from "@/components/admin/RestoreVersionButton";

interface VersionRow {
    id: number;
    operation: "UPDATE" | "DELETE";
    created_at: string;
    snapshot: { title?: string; content?: string; published?: boolean; updated_at?: string };
}

const MAX_VERSIONS = 100;

function formatDateTime(value: string): string {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : `${parsed.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "medium", timeZone: "UTC" })} UTC`;
}

// Version history: every earlier state of the article (written by the article_record_version trigger)
export default async function ArticleHistoryPage({ params }: { params: Promise<{ slug: string }> }): Promise<React.JSX.Element> {
    const slug = (await params).slug;
    const { supabase } = await requireAdmin(`/admin/articles/${encodeURIComponent(slug)}/history`);

    const { data, error } = await supabase
        .from("article_versions")
        .select("id, operation, created_at, snapshot")
        .eq("slug", slug)
        .order("created_at", { ascending: false })
        .limit(MAX_VERSIONS);

    const versions = (data ?? []) as VersionRow[];

    return (
        <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-bold matrix-glow text-green-700 dark:text-green-300">History: /{slug}</h1>
                <Link href={`/admin/articles/${encodeURIComponent(slug)}/edit`} className="text-sm text-green-700 dark:text-green-300 hover:underline">
                    ← Back to editor
                </Link>
            </div>

            {error && (
                <p role="alert" className="mb-4 rounded-md border border-red-500/40 p-3 text-sm text-red-600 dark:text-red-400">
                    Could not load history: {error.message}. Has scripts/sql/DDL/createArticleVersionsTable.sql been run?
                </p>
            )}

            {!error && versions.length === 0 && (
                <p className="glass-card p-6 text-sm text-green-800/70 dark:text-green-200/80">
                    No earlier versions yet. A snapshot is stored automatically every time this article is updated or deleted.
                </p>
            )}

            <ol className="flex flex-col gap-4">
                {versions.map((version) => (
                    <li key={version.id} className="glass-card p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="font-medium text-green-800 dark:text-green-200">{version.snapshot.title ?? "(untitled)"}</p>
                                <p className="text-xs text-green-700/70 dark:text-green-300/70">
                                    Saved before {version.operation === "DELETE" ? "deletion" : "an edit"} · {formatDateTime(version.created_at)}
                                    {version.snapshot.published === false && " · was a draft"}
                                </p>
                            </div>
                            <RestoreVersionButton versionId={version.id} />
                        </div>
                        <details className="mt-3">
                            <summary className="cursor-pointer text-sm text-green-700 dark:text-green-300">Show content</summary>
                            <pre className="code-font mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded-md border border-green-500/20 p-3 text-xs matrix-scrollbar">
                                {version.snapshot.content ?? ""}
                            </pre>
                        </details>
                    </li>
                ))}
            </ol>
        </div>
    );
}
