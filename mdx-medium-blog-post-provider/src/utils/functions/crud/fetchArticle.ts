import getSupabaseClient from "../supabase_client/SupabaseClient";
import type { ArticleRecordType } from "@/utils/types";

// Fetch a single article from Supabase by slug
// Returns null when no article matches; throws only when the query itself fails
export default async function fetchArticle(articleName: string): Promise<ArticleRecordType | null> {
  const slug = articleName.trim();

  if (slug.length === 0) {
    return null;
  }

  const { data, error } = await getSupabaseClient()
    .from('Article')
    .select('*')
    .eq('slug', slug)
    .maybeSingle(); // Zero rows resolves to null instead of an error

  if (error) {
    console.error('Error fetching article:', {
      slug,
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint
    });
    throw new Error("Could not fetch requested Article");
  }

  return (data as ArticleRecordType | null) ?? null;
}
