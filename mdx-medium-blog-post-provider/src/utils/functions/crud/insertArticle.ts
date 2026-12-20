import getSupabaseClient from '../supabase_client/SupabaseClient';
import loadArticleFile from '../validation/loadArticleFile';
import slugifyTitle from '../content/slugifyTitle';
import buildArticleRow from './buildArticleRow';

export interface InsertArticleOptions {
    // Derive the slug from the frontmatter title instead of the filename
    slugFromTitle?: boolean;
}

// Insert an article into the Supabase Article table from src/markdown/<fileName>.mdx
// The file's frontmatter is validated against articleFrontmatterSchema before any write;
// invalid or missing fields throw an ArticleValidationError and nothing is inserted.
// Slug precedence: frontmatter `slug` > title (when slugFromTitle) > filename.
// Resolves to the slug the article was stored under.
export default async function insertArticle(fileName: string, options: InsertArticleOptions = {}): Promise<string> {
    const parsed = loadArticleFile(fileName.trim());
    const derivedSlug = options.slugFromTitle ? slugifyTitle(parsed.frontmatter.title) : fileName.trim();
    const slug = parsed.frontmatter.slug ?? derivedSlug;

    if (slug.length === 0) {
        throw new Error(`Could not derive a slug from the title "${parsed.frontmatter.title}". Add a \`slug\` to the frontmatter.`);
    }

    const client = getSupabaseClient();
    const row = await buildArticleRow(client, parsed);
    const { error } = await client.from('Article').insert([{ slug, ...row }]);

    if (error) {
        throw new Error(`Could not insert article "${slug}": ${error.message}`);
    }

    return slug;
}
