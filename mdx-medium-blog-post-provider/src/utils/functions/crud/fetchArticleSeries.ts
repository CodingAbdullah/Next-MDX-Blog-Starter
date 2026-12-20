import getSupabaseClient from "../supabase_client/SupabaseClient";

export interface SeriesPart {
    slug: string;
    title: string;
    series_order: number;
}

export interface ArticleSeries {
    slug: string;
    title: string;
    description: string;
    parts: SeriesPart[];
}

// Fetch a series and its visible parts in order. Returns null when the series is missing,
// has no visible parts, or the series migration has not been run (series are optional).
export default async function fetchArticleSeries(seriesId: string): Promise<ArticleSeries | null> {
    const client = getSupabaseClient();

    const [seriesResult, partsResult] = await Promise.all([
        client.from("series").select("slug, title, description").eq("id", seriesId).maybeSingle(),
        client
            .from("Article")
            .select("slug, title, series_order")
            .eq("series_id", seriesId)
            .order("series_order", { ascending: true }),
    ]);

    if (seriesResult.error || partsResult.error || !seriesResult.data) {
        if (seriesResult.error || partsResult.error) {
            console.error("Could not fetch article series:", seriesResult.error?.message ?? partsResult.error?.message);
        }
        return null;
    }

    const parts = ((partsResult.data ?? []) as SeriesPart[]).filter((part) => typeof part.series_order === "number");

    if (parts.length === 0) {
        return null;
    }

    const series = seriesResult.data as { slug: string; title: string; description: string };

    return { ...series, parts };
}
