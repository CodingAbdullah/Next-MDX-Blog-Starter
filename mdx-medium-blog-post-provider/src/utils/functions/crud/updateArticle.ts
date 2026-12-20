import getSupabaseClient from "../supabase_client/SupabaseClient";
import loadArticleFile from "../validation/loadArticleFile";
import buildArticleRow from "./buildArticleRow";

// Update an existing article in Supabase from src/markdown/<mdxFileName>.mdx
// The file's frontmatter is validated against articleFrontmatterSchema before any write,
// then both the content and the frontmatter-derived metadata are synced to the row.
export default async function updateArticle(articleSlug: string, mdxFileName: string): Promise<void> {
    const parsed = loadArticleFile(mdxFileName.trim());
    const client = getSupabaseClient();
    const row = await buildArticleRow(client, parsed);

    const { data, error } = await client
        .from("Article")
        .update(row)
        .eq("slug", articleSlug.trim())
        .select("slug");

    if (error) {
        throw new Error(`Could not update article "${articleSlug}": ${error.message}`);
    }

    if (!data || data.length === 0) {
        throw new Error(`No article found with slug "${articleSlug}" (drafts can only be edited from /admin).`);
    }
}
