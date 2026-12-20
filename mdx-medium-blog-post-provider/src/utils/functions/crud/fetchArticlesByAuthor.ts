import getSupabaseClient from "../supabase_client/SupabaseClient";

// Article summary returned to the author profile page
// Excludes the heavy `content` column to keep payloads small
export interface AuthorArticleSummary {
    slug: string;
    title: string;
    description: string;
    cover_image_url: string;
    tags: string[];
    date: string;
    reading_time: string;
}

// Fetch all visible articles by an author, newest first.
// Uses the author_id foreign key when the author comes from the authors table,
// otherwise matches the denormalised `articleAuthorName` column.
export default async function fetchArticlesByAuthor(authorName: string, authorId: string | null = null): Promise<AuthorArticleSummary[]> {
    const baseQuery = getSupabaseClient()
        .from("Article")
        .select("slug, title, description, cover_image_url, tags, date, reading_time");

    const filteredQuery = authorId
        ? baseQuery.eq("author_id", authorId)
        : baseQuery.eq("articleAuthorName", authorName.trim());

    const { data, error } = await filteredQuery.order("date", { ascending: false });

    if (error) {
        throw new Error("Could not fetch articles for author");
    }

    return (data ?? []) as AuthorArticleSummary[];
}
