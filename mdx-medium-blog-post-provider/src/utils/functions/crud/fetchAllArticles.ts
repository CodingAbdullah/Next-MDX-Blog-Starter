import getSupabaseClient from "../supabase_client/SupabaseClient";
import type { ArticleRecordType } from "@/utils/types";

// PostgREST caps a single response (1000 rows by default), so read in batches
const BATCH_SIZE = 1000;

// Fetch every visible article from Supabase, newest first.
// Pages through the table so large blogs are never silently truncated.
export default async function fetchAllArticles(): Promise<ArticleRecordType[]> {
    const client = getSupabaseClient();
    const articles: ArticleRecordType[] = [];

    for (let from = 0; ; from += BATCH_SIZE) {
        const { data, error } = await client
            .from('Article')
            .select('*')
            .order('date', { ascending: false })
            .order('slug', { ascending: true })
            .range(from, from + BATCH_SIZE - 1);

        if (error) {
            throw new Error("Could not fetch articles");
        }

        const batch = (data ?? []) as ArticleRecordType[];
        articles.push(...batch);

        if (batch.length < BATCH_SIZE) {
            return articles;
        }
    }
}
