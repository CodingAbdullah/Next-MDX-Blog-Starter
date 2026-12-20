import Link from "next/link";
import { ChevronLeft, ChevronRight, Library } from "lucide-react";
import { fetchArticleSeries } from "@/utils/functions";

// "Part N of M" navigator for articles that belong to a series (Server Component, no JS shipped)
export default async function ArticleSeriesNav({ seriesId, currentSlug }: { seriesId: string; currentSlug: string }): Promise<React.JSX.Element | null> {
    const series = await fetchArticleSeries(seriesId);

    if (!series) {
        return null;
    }

    const currentIndex = series.parts.findIndex((part) => part.slug === currentSlug);

    if (currentIndex === -1) {
        return null;
    }

    const previous = series.parts[currentIndex - 1];
    const next = series.parts[currentIndex + 1];

    return (
        <nav aria-label={`Series: ${series.title}`} className="glass-card p-4 sm:p-6 mb-8">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-green-700 dark:text-green-400">
                <Library className="h-4 w-4" aria-hidden="true" />
                Series · Part {currentIndex + 1} of {series.parts.length}
            </p>
            <h2 className="mt-1 text-lg sm:text-xl font-semibold text-green-700 dark:text-green-300">{series.title}</h2>
            {series.description && (
                <p className="mt-1 text-sm text-green-800/70 dark:text-green-200/80">{series.description}</p>
            )}

            <details className="mt-3 group">
                <summary className="cursor-pointer text-sm text-green-700 dark:text-green-300 hover:underline">
                    All parts in this series
                </summary>
                <ol className="mt-2 list-decimal pl-6 space-y-1 text-sm">
                    {series.parts.map((part) => (
                        <li key={part.slug} className="text-green-800/80 dark:text-green-200/80">
                            {part.slug === currentSlug ? (
                                <span aria-current="page" className="font-semibold text-green-700 dark:text-green-300">
                                    {part.title}
                                </span>
                            ) : (
                                <Link href={`/dynamic/${encodeURIComponent(part.slug)}`} className="hover:underline">
                                    {part.title}
                                </Link>
                            )}
                        </li>
                    ))}
                </ol>
            </details>

            {(previous || next) && (
                <div className="mt-4 flex flex-col sm:flex-row justify-between gap-3 text-sm print:hidden">
                    {previous ? (
                        <Link
                            href={`/dynamic/${encodeURIComponent(previous.slug)}`}
                            className="inline-flex items-center gap-1 text-green-700 dark:text-green-300 hover:underline"
                        >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                            <span><span className="sr-only">Previous part: </span>{previous.title}</span>
                        </Link>
                    ) : <span />}
                    {next && (
                        <Link
                            href={`/dynamic/${encodeURIComponent(next.slug)}`}
                            className="inline-flex items-center gap-1 text-green-700 dark:text-green-300 hover:underline sm:text-right"
                        >
                            <span><span className="sr-only">Next part: </span>{next.title}</span>
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    )}
                </div>
            )}
        </nav>
    );
}
