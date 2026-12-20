import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import ArticlesListing from "@/components/ArticlesListing";

interface ArticlesPageProps {
    params: Promise<{ page: string }>;
}

// Pages are generated on first request and cached (ISR); refreshed hourly and via /api/revalidate
export const revalidate = 3600;

export function generateStaticParams(): { page: string }[] {
    return [];
}

// Only canonical positive integers ("2", not "02" or "2.0")
function parsePage(value: string): number | null {
    return /^[1-9]\d{0,5}$/.test(value) ? Number(value) : null;
}

export async function generateMetadata({ params }: ArticlesPageProps): Promise<Metadata> {
    const page = parsePage((await params).page);

    return {
        title: `All Articles — Page ${page ?? ""} | Create Next MDX Blog App`,
        description: "Every published article, newest first.",
        alternates: page ? { canonical: `/articles/page/${page}` } : undefined,
    };
}

export default async function PaginatedArticlesPage({ params }: ArticlesPageProps): Promise<React.JSX.Element> {
    const page = parsePage((await params).page);

    if (page === null) {
        notFound();
    }

    if (page === 1) {
        permanentRedirect("/articles");
    }

    return <ArticlesListing page={page} />;
}
