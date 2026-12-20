import type { SupabaseClient } from "@supabase/supabase-js";
import type { ArticleMetadataRow, ParsedArticleSource } from "../validation/parseArticleSource";

export interface ArticleRowPayload extends ArticleMetadataRow {
    content: string;
    series_id?: string | null;
    series_order?: number | null;
}

// Turn a validated MDX document into the column payload for an Article insert/update.
// A `series` slug in frontmatter is resolved (and created if new) through the
// ensure_series RPC from scripts/sql/DDL/createSeriesTable.sql.
export default async function buildArticleRow(client: SupabaseClient, parsed: ParsedArticleSource): Promise<ArticleRowPayload> {
    const row: ArticleRowPayload = { ...parsed.metadata, content: parsed.rawContent };
    const { series, seriesOrder } = parsed.frontmatter;

    if (series !== undefined && seriesOrder !== undefined) {
        const { data, error } = await client.rpc("ensure_series", { series_slug: series });

        if (error || typeof data !== "string") {
            throw new Error(`Could not resolve series "${series}": ${error?.message ?? "no id returned"}. Has createSeriesTable.sql been run?`);
        }

        row.series_id = data;
        row.series_order = seriesOrder;
    }

    return row;
}
