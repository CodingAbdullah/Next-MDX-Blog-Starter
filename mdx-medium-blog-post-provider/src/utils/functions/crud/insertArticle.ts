import getSupabaseClient from '../supabase_client/SupabaseClient';
import loadArticleFile from '../validation/loadArticleFile';

// Insert an article into the Supabase Article table from src/markdown/<fileName>.mdx
// The file's frontmatter is validated against articleFrontmatterSchema before any write;
// invalid or missing fields throw an ArticleValidationError and nothing is inserted.
// The filename (without extension) becomes the article slug.
export default async function insertArticle(fileName: string): Promise<null> {
    const slug = fileName.trim();
    const { metadata, rawContent } = loadArticleFile(slug);

    const { data, error } = await getSupabaseClient()
        .from('Article')
        .insert([
            {
                slug,
                ...metadata,
                content: rawContent,
            }
        ]);

    // Conditionally return data based on Supabase query result
    if (error) {
        throw error;
    }

    return data;
}
