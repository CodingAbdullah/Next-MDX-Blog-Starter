import getSupabaseClient from "../supabase_client/SupabaseClient";
import loadArticleFile from "../validation/loadArticleFile";

// Update an existing article in Supabase from src/markdown/<mdxFileName>.mdx
// The file's frontmatter is validated against articleFrontmatterSchema before any write,
// then both the content and the frontmatter-derived metadata are synced to the row.
export default async function updateArticle(articleSlug: string, mdxFileName: string): Promise<null> {
    const { metadata, rawContent } = loadArticleFile(mdxFileName.trim());

    const { data, error } = await getSupabaseClient()
        .from("Article")
        .update({ ...metadata, content: rawContent })
        .eq("slug", articleSlug.trim());

    // Conditionally return to the client, the result
    if (error) {
        throw new Error("Could not update article");
    }

    return data;
}
