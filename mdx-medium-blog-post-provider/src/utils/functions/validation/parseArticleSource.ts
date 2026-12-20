import matter from "gray-matter";
import { z } from "zod";
import ArticleAuthorInfoList from "../../constants/ArticleAuthorInfoList";
import calculateReadingTime from "../content/calculateReadingTime";
import { articleFrontmatterSchema, type ArticleFrontmatter } from "./articleFrontmatterSchema";

// Row shape for the Article table metadata (everything except `slug` and `content`).
// Publishing fields are only present when the frontmatter sets them, so databases that
// have not run createAdminAndPublishingWorkflow.sql keep accepting inserts.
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
    published?: boolean;
    publish_at?: string;
}

export interface ParsedArticleSource {
    frontmatter: ArticleFrontmatter;
    metadata: ArticleMetadataRow;
    // MDX body without frontmatter
    body: string;
    // Full source (frontmatter included); MDXRemoteArticle strips it at render time
    rawContent: string;
}

// Thrown when an MDX document's slug or frontmatter fails validation
export class ArticleValidationError extends Error {
    constructor(source: string, details: string) {
        super(`Invalid article "${source}":\n${details}`);
        this.name = "ArticleValidationError";
    }
}

const toMetadataRow = (frontmatter: ArticleFrontmatter, rawContent: string): ArticleMetadataRow => ({
    title: frontmatter.title,
    description: frontmatter.description,
    cover_image_url: frontmatter.image,
    tags: frontmatter.tags,
    github_gists: frontmatter.githubGists,
    date: frontmatter.publishedAt,
    articleAuthorName: frontmatter.author,
    articleAuthorDescription: frontmatter.authorDescription ?? ArticleAuthorInfoList.authorDescription,
    articleAuthorProfileImageURL: frontmatter.authorImage ?? ArticleAuthorInfoList.authorProfileImageURL,
    // Calculated from the MDX word count unless explicitly overridden
    reading_time: frontmatter.readingTime ?? calculateReadingTime(rawContent),
    ...(frontmatter.published !== undefined ? { published: frontmatter.published } : {}),
    ...(frontmatter.publishAt !== undefined ? { publish_at: frontmatter.publishAt } : {}),
});

// Validate an MDX document (frontmatter + body) and map it to an Article row.
// Pure — no filesystem access — so the admin dashboard, CLI and bulk importer share it.
// `sourceLabel` names the document in error messages (file path or "editor").
export default function parseArticleSource(rawContent: string, sourceLabel: string): ParsedArticleSource {
    let parsedFile: matter.GrayMatterFile<string>;

    try {
        // An empty options object bypasses gray-matter's global cache, so edits are always re-parsed
        parsedFile = matter(rawContent, {});
    } catch (error: unknown) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new ArticleValidationError(sourceLabel, `Frontmatter is not valid YAML: ${reason}`);
    }

    if (parsedFile.content.trim().length === 0) {
        throw new ArticleValidationError(sourceLabel, "Article body is empty.");
    }

    const frontmatterResult = articleFrontmatterSchema.safeParse(parsedFile.data);

    if (!frontmatterResult.success) {
        throw new ArticleValidationError(sourceLabel, z.prettifyError(frontmatterResult.error));
    }

    return {
        frontmatter: frontmatterResult.data,
        metadata: toMetadataRow(frontmatterResult.data, rawContent),
        body: parsedFile.content,
        rawContent,
    };
}
