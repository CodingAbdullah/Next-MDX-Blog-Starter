import getSupabaseClient from "../supabase_client/SupabaseClient";
import { FEATURED_AUTHOR_NAME } from "../../constants/FeaturedAuthorConstants";

// Article summary returned to the RSS feed route
// Excludes the heavy `content` column to keep payloads small
export interface ArticleFeedItem {
    slug: string;
    title: string;
    description: string;
    cover_image_url: string;
    tags: string[];
    date: string;
    articleAuthorName: string;
}

// Fetch all articles for the RSS feed, newest first (scoped to FEATURED_AUTHOR_NAME when set)
export default async function fetchArticleFeed(): Promise<ArticleFeedItem[]> {
    let query = getSupabaseClient()
        .from("Article")
        .select("slug, title, description, cover_image_url, tags, date, articleAuthorName");

    if (FEATURED_AUTHOR_NAME) {
        query = query.eq("articleAuthorName", FEATURED_AUTHOR_NAME);
    }

    const { data, error } = await query.order("date", { ascending: false });

    if (error) {
        throw new Error("Could not fetch articles for RSS feed");
    }

    return (data ?? []) as ArticleFeedItem[];
}
