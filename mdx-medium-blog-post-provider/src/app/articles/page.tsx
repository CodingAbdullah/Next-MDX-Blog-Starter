import type { Metadata } from "next";
import ArticlesListing from "@/components/ArticlesListing";

export const metadata: Metadata = {
    title: "All Articles | Create Next MDX Blog App",
    description: "Every published article, newest first.",
    alternates: { canonical: "/articles" },
};

// Statically generated, refreshed hourly and on demand via /api/revalidate
export const revalidate = 3600;

export default function ArticlesPage(): React.JSX.Element {
    return <ArticlesListing page={1} />;
}
