import { revalidatePath } from "next/cache";

// Every cached surface that lists articles. Article pages themselves render per request,
// so a scheduled post becomes visible there the moment its publish_at passes (RLS);
// these listings are statically cached (ISR) and need an explicit refresh.
const LISTING_PATHS = ["/", "/feed.xml", "/sitemap.xml", "/articles", "/tags", "/authors"] as const;

export function revalidateArticleListings(): void {
    for (const listingPath of LISTING_PATHS) {
        revalidatePath(listingPath);
    }

    revalidatePath("/dynamic/[dynamic_blog_post]", "page");
    revalidatePath("/tags/[tag]", "page");
    revalidatePath("/authors/[slug]", "page");
}

export function revalidateArticle(slug: string): void {
    revalidatePath(`/dynamic/${encodeURIComponent(slug)}`);
    revalidateArticleListings();
}
