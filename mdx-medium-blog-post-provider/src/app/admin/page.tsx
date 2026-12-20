import Link from "next/link";
import { requireAdmin } from "@/utils/functions/auth";
import AdminArticleActions from "@/components/admin/AdminArticleActions";

// Columns from later migrations are optional so the dashboard still loads before they are run
interface AdminArticleRow {
    slug: string;
    title: string;
    date: string;
    updated_at?: string | null;
    published?: boolean | null;
    publish_at?: string | null;
}

type Status = "Published" | "Draft" | "Scheduled";

// Evaluated at request time (this page is dynamic)
function articleStatus(article: AdminArticleRow): Status {
    if (article.published === false) return "Draft";
    if (article.publish_at && new Date(article.publish_at).getTime() > Date.now()) return "Scheduled";
    return "Published";
}

const STATUS_CLASSES: Record<Status, string> = {
    Published: "bg-green-600 text-white",
    Draft: "bg-zinc-500 text-white",
    Scheduled: "bg-amber-400 text-black",
};

function formatDateTime(value: string | null | undefined): string {
    if (!value) return "—";
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";
}

// Admin dashboard: every article (drafts and scheduled included, via the admin's RLS rights)
export default async function AdminDashboardPage(): Promise<React.JSX.Element> {
    const { supabase } = await requireAdmin("/admin");
    const { data, error } = await supabase
        .from("Article")
        .select("*")
        .order("date", { ascending: false });

    if (error) {
        return (
            <p role="alert" className="rounded-md border border-red-500/40 p-4 text-sm text-red-600 dark:text-red-400">
                Could not load articles: {error.message}. Have the SQL migrations in scripts/sql/DDL been run?
            </p>
        );
    }

    const articles = (data ?? []) as AdminArticleRow[];

    return (
        <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl sm:text-3xl font-bold matrix-glow text-green-700 dark:text-green-300">Articles</h1>
                <Link href="/admin/articles/new" className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
                    New article
                </Link>
            </div>

            {articles.length === 0 ? (
                <p className="glass-card p-6 text-center text-sm text-green-800/70 dark:text-green-200/80">No articles yet.</p>
            ) : (
                <div className="glass-card overflow-x-auto p-0">
                    <table className="min-w-full text-sm">
                        <caption className="sr-only">All articles</caption>
                        <thead className="border-b border-green-500/30 text-left text-green-700 dark:text-green-300">
                            <tr>
                                <th scope="col" className="px-4 py-3">Title</th>
                                <th scope="col" className="px-4 py-3">Status</th>
                                <th scope="col" className="px-4 py-3">Goes live</th>
                                <th scope="col" className="px-4 py-3">Last edited</th>
                                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {articles.map((article) => {
                                const status = articleStatus(article);
                                return (
                                    <tr key={article.slug} className="border-b border-green-500/10 align-top">
                                        <td className="px-4 py-3">
                                            <Link href={`/admin/articles/${encodeURIComponent(article.slug)}/edit`} className="font-medium text-green-800 hover:underline dark:text-green-200">
                                                {article.title}
                                            </Link>
                                            <div className="text-xs text-green-700/60 dark:text-green-300/60">/{article.slug}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_CLASSES[status]}`}>{status}</span>
                                        </td>
                                        <td className="px-4 py-3 text-green-800/80 dark:text-green-200/80">{formatDateTime(article.publish_at)}</td>
                                        <td className="px-4 py-3 text-green-800/80 dark:text-green-200/80">{formatDateTime(article.updated_at)}</td>
                                        <td className="px-4 py-3">
                                            <AdminArticleActions slug={article.slug} title={article.title} published={article.published !== false} />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
