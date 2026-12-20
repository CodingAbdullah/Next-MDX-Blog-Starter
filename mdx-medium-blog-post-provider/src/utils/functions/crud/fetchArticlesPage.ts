import getSupabaseClient from "../supabase_client/SupabaseClient";
import { FEATURED_AUTHOR_NAME } from "../../constants/FeaturedAuthorConstants";

export const ARTICLES_PAGE_SIZE = 9;

// Lightweight article card data (no `content` column)
export interface ArticleListItem {
    slug: string;
    title: string;
    description: string;
    cover_image_url: string;
    tags: string[] | null;
    date: string;
    reading_time: string;
    articleAuthorName: string;
}

export interface ArticlesPage {
    articles: ArticleListItem[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
}

// Fetch one page of visible articles, newest first, with an exact total for pagination.
// `page` is 1-based; out-of-range pages return an empty list with the real totals.
export default async function fetchArticlesPage(page: number, pageSize: number = ARTICLES_PAGE_SIZE): Promise<ArticlesPage> {
    const safePage = Number.isInteger(page) && page > 0 ? page : 1;
    const safePageSize = Math.min(Math.max(Math.trunc(pageSize), 1), 50);
    const from = (safePage - 1) * safePageSize;

    let query = getSupabaseClient()
        .from("Article")
        .select("slug, title, description, cover_image_url, tags, date, reading_time, articleAuthorName", { count: "exact" });

    if (FEATURED_AUTHOR_NAME) {
        query = query.eq("articleAuthorName", FEATURED_AUTHOR_NAME);
    }

    const { data, error, count } = await query
        .order("date", { ascending: false })
        .order("slug", { ascending: true })
        .range(from, from + safePageSize - 1);

    // PostgREST answers an offset past the end with 416 (PGRST103); treat it as an empty page
    if (error && error.code !== "PGRST103") {
        throw new Error("Could not fetch articles");
    }

    const totalCount = count ?? 0;

    return {
        articles: (data ?? []) as ArticleListItem[],
        page: safePage,
        pageSize: safePageSize,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / safePageSize)),
    };
}
