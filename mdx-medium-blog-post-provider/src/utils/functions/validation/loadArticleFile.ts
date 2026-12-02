import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { z } from "zod";
import ArticleAuthorInfoList from "../../constants/ArticleAuthorInfoList";
import { articleFrontmatterSchema, articleSlugSchema, type ArticleFrontmatter } from "./articleFrontmatterSchema";

// Average adult reading speed used to derive `reading_time` when not supplied
const WORDS_PER_MINUTE = 200;

// Directory holding article MDX files (src/markdown), resolved relative to this module
const MARKDOWN_DIR = path.resolve(__dirname, "..", "..", "..", "markdown");

// Row shape for the Article table metadata (everything except `slug` and `content`)
export interface ArticleMetadataRow {
    title: string;
    description: string;
    cover_image_url: string;
    tags: string[];
    github_gists: string[];
    date: string;
    articleAuthorName: string;
    articleAuthorDescription: string;
    articleAuthorProfileImageURL: string;
    reading_time: string;
}

export interface LoadedArticleFile {
    frontmatter: ArticleFrontmatter;
    metadata: ArticleMetadataRow;
    // Full file contents (frontmatter included); MDXRemoteArticle strips it at render time
    rawContent: string;
}

// Thrown when an MDX file's slug or frontmatter fails validation
export class ArticleValidationError extends Error {
    constructor(filePath: string, details: string) {
        super(`Invalid article "${filePath}":\n${details}`);
        this.name = "ArticleValidationError";
    }
}

const estimateReadingTime = (body: string): string => {
    const wordCount = body.split(/\s+/).filter((word: string): boolean => word.length > 0).length;
    return `${Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE))} min read`;
};

const toMetadataRow = (frontmatter: ArticleFrontmatter, body: string): ArticleMetadataRow => ({
    title: frontmatter.title,
    description: frontmatter.description,
    cover_image_url: frontmatter.image,
    tags: frontmatter.tags,
    github_gists: frontmatter.githubGists,
    date: frontmatter.publishedAt,
    articleAuthorName: frontmatter.author,
    articleAuthorDescription: frontmatter.authorDescription ?? ArticleAuthorInfoList.authorDescription,
    articleAuthorProfileImageURL: frontmatter.authorImage ?? ArticleAuthorInfoList.authorProfileImageURL,
    reading_time: frontmatter.readingTime ?? estimateReadingTime(body),
});

// Read src/markdown/<fileName>.mdx, validate its frontmatter, and map it to an Article row.
// Throws ArticleValidationError on invalid input so nothing malformed reaches Supabase.
export default function loadArticleFile(fileName: string): LoadedArticleFile {
    const slugResult = articleSlugSchema.safeParse(fileName);
    if (!slugResult.success) {
        throw new ArticleValidationError(fileName, z.prettifyError(slugResult.error));
    }

    const filePath = path.join(MARKDOWN_DIR, `${slugResult.data}.mdx`);
    if (!fs.existsSync(filePath)) {
        throw new Error(`MDX file not found: ${filePath}`);
    }

    const rawContent = fs.readFileSync(filePath, "utf-8");

    let parsedFile: matter.GrayMatterFile<string>;
    try {
        parsedFile = matter(rawContent);
    } catch (error: unknown) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new ArticleValidationError(filePath, `Frontmatter is not valid YAML: ${reason}`);
    }

    if (parsedFile.content.trim().length === 0) {
        throw new ArticleValidationError(filePath, "Article body is empty.");
    }

    const frontmatterResult = articleFrontmatterSchema.safeParse(parsedFile.data);
    if (!frontmatterResult.success) {
        throw new ArticleValidationError(filePath, z.prettifyError(frontmatterResult.error));
    }

    return {
        frontmatter: frontmatterResult.data,
        metadata: toMetadataRow(frontmatterResult.data, parsedFile.content),
        rawContent,
    };
}
