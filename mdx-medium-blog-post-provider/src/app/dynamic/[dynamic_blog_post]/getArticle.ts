import { cache } from "react";
import { draftMode } from "next/headers";
import { fetchArticle } from "@/utils/functions";
import { getAuthSession } from "@/utils/functions/auth";
import type { ArticleRecordType } from "@/utils/types";

export interface ArticleLookup {
    article: ArticleRecordType | null;
    // true when the article was loaded through Draft Mode by an admin (may be unpublished)
    isPreview: boolean;
}

// Draft Mode: fetch with the signed-in admin's session so RLS also returns drafts and
// scheduled posts. Anyone else with a stale preview cookie just gets the public view.
async function fetchPreviewArticle(slug: string): Promise<ArticleRecordType | null | undefined> {
    const { supabase, isAdmin } = await getAuthSession();

    if (!isAdmin) {
        return undefined;
    }

    const { data, error } = await supabase.from("Article").select("*").eq("slug", slug.trim()).maybeSingle();

    if (error) {
        throw new Error("Could not fetch requested Article");
    }

    return (data as ArticleRecordType | null) ?? null;
}

// Request-scoped memoised article lookup, so generateMetadata and the page share one Supabase query.
// Kept beside the route (not in the crud barrel) so the CLI script never pulls in React.
const getArticleLookup = cache(async (slug: string): Promise<ArticleLookup> => {
    if ((await draftMode()).isEnabled) {
        const previewArticle = await fetchPreviewArticle(slug);

        if (previewArticle !== undefined) {
            return { article: previewArticle, isPreview: true };
        }
    }

    return { article: await fetchArticle(slug), isPreview: false };
});

const getArticle = async (slug: string): Promise<ArticleRecordType | null> => (await getArticleLookup(slug)).article;

export { getArticleLookup };
export default getArticle;
