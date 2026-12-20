import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { fetchArticlesPage, type ArticlesPage } from "@/utils/functions";

function formatPublishDate(value: string): string {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
        ? value
        : parsed.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

function pageHref(page: number): string {
    return page <= 1 ? "/articles" : `/articles/page/${page}`;
}

// Page numbers to show: first, last, and a window around the current page, with gaps as null
function visiblePages(current: number, total: number): (number | null)[] {
    const pages = new Set<number>([1, total, current - 1, current, current + 1]);
    const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
    const result: (number | null)[] = [];

    sorted.forEach((page, index) => {
        if (index > 0 && page - sorted[index - 1] > 1) result.push(null);
        result.push(page);
    });

    return result;
}

function Pagination({ page, totalPages }: { page: number; totalPages: number }): React.JSX.Element | null {
    if (totalPages <= 1) return null;

    const linkClass = "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-md border border-green-500/40 px-3 text-sm text-green-700 hover:bg-green-100 dark:text-green-300 dark:hover:bg-green-900/40";

    return (
        <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {page > 1 && (
                <Link href={pageHref(page - 1)} rel="prev" className={linkClass}>
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
                </Link>
            )}
            {visiblePages(page, totalPages).map((entry, index) =>
                entry === null ? (
                    <span key={`gap-${index}`} className="px-1 text-green-700/60 dark:text-green-300/60" aria-hidden="true">…</span>
                ) : entry === page ? (
                    <span key={entry} aria-current="page" className={`${linkClass} bg-green-600 text-white dark:bg-green-500 dark:text-black hover:bg-green-600`}>
                        {entry}
                    </span>
                ) : (
                    <Link key={entry} href={pageHref(entry)} className={linkClass} aria-label={`Page ${entry}`}>
                        {entry}
                    </Link>
                )
            )}
            {page < totalPages && (
                <Link href={pageHref(page + 1)} rel="next" className={linkClass}>
                    Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
            )}
        </nav>
    );
}

// Paginated list of every published article (Server Component)
export default async function ArticlesListing({ page }: { page: number }): Promise<React.JSX.Element> {
    let result: ArticlesPage;

    try {
        result = await fetchArticlesPage(page);
    } catch {
        result = { articles: [], page, pageSize: 0, totalCount: 0, totalPages: 1 };
    }

    if (page > 1 && page > result.totalPages) {
        notFound();
    }

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <main id="main-content" className="flex-grow px-4 py-8 sm:py-12">
                <div className="max-w-5xl mx-auto">
                    <header className="mb-8 sm:mb-12 text-center">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 matrix-glow text-green-700 dark:text-green-300">All Articles</h1>
                        <p className="text-sm sm:text-base text-green-800/70 dark:text-green-200/80">
                            {result.totalCount === 1 ? "1 article" : `${result.totalCount} articles`}
                            {result.totalPages > 1 && ` · Page ${result.page} of ${result.totalPages}`}
                        </p>
                    </header>

                    {result.articles.length === 0 ? (
                        <div className="glass-card p-6 sm:p-8 text-center">
                            <p className="text-sm sm:text-base text-green-800/70 dark:text-green-200/80">No articles have been published yet.</p>
                        </div>
                    ) : (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                            {result.articles.map((article, index) => (
                                <li key={article.slug}>
                                    <Link
                                        href={`/dynamic/${encodeURIComponent(article.slug)}`}
                                        className="glass-card flex h-full flex-col gap-3 p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:bg-accent/30"
                                    >
                                        {article.cover_image_url && (
                                            <div className="relative w-full h-36 shrink-0 overflow-hidden rounded-lg">
                                                <Image
                                                    src={article.cover_image_url}
                                                    alt={article.title}
                                                    fill
                                                    priority={index < 3}
                                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                    className="object-cover"
                                                />
                                            </div>
                                        )}
                                        {article.tags?.[0] && (
                                            <Badge className="self-start bg-green-50 text-green-800 border border-green-300/60 dark:bg-green-900/60 dark:text-green-100 dark:border-green-500/50">
                                                {article.tags[0]}
                                            </Badge>
                                        )}
                                        <h2 className="text-base sm:text-lg font-semibold leading-tight text-green-700 dark:text-green-300 line-clamp-2">{article.title}</h2>
                                        <p className="text-xs sm:text-sm text-green-800/70 dark:text-green-200/80 line-clamp-3">{article.description}</p>
                                        <p className="mt-auto text-xs text-green-600/70 dark:text-green-400/70">
                                            {formatPublishDate(article.date)}
                                            {article.reading_time && ` · ${article.reading_time}`}
                                        </p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}

                    <Pagination page={result.page} totalPages={result.totalPages} />

                    <div className="mt-10 text-center">
                        <Link href="/" className="text-sm sm:text-base text-green-700 dark:text-green-300 hover:underline">← Back to home</Link>
                    </div>
                </div>
            </main>
        </div>
    );
}
