import fs from "fs/promises";
import path from "path";
import { articleSlugSchema } from "../validation/articleFrontmatterSchema";
import calculateReadingTime from "../content/calculateReadingTime";
import type { ArticleRecordType } from "@/utils/types";

export const isDevelopment = process.env.NODE_ENV === "development";

// Absolute path of the local MDX source for a slug, or null for slugs that are not safe filenames
export function localArticlePath(slug: string): string | null {
    const parsed = articleSlugSchema.safeParse(slug);
    return parsed.success ? path.join(process.cwd(), "src", "markdown", `${parsed.data}.mdx`) : null;
}

// Development only: when src/markdown/<slug>.mdx exists, render its current contents instead
// of the copy stored in Supabase, so saving the file shows the change without re-running the CLI.
// Metadata (title, tags, ...) still comes from the database row. A no-op in production.
export default async function applyLocalArticleOverride(article: ArticleRecordType): Promise<ArticleRecordType> {
    if (!isDevelopment) {
        return article;
    }

    const filePath = localArticlePath(article.slug);

    if (!filePath) {
        return article;
    }

    try {
        const content = await fs.readFile(filePath, "utf-8");
        return { ...article, content, reading_time: calculateReadingTime(content) };
    } catch {
        // No local file for this slug — use the database copy
        return article;
    }
}
