import fs from "fs";
import path from "path";
import { z } from "zod";
import { articleSlugSchema } from "./articleFrontmatterSchema";
import parseArticleSource, { ArticleValidationError, type ParsedArticleSource } from "./parseArticleSource";

export { ArticleValidationError };
export type { ArticleMetadataRow } from "./parseArticleSource";

// Directory holding article MDX files (src/markdown), resolved relative to this module
export const MARKDOWN_DIR = path.resolve(__dirname, "..", "..", "..", "markdown");

export type LoadedArticleFile = ParsedArticleSource;

// Read a single .md/.mdx file at an absolute path and validate it
export function loadArticleFromPath(filePath: string): LoadedArticleFile {
    if (!fs.existsSync(filePath)) {
        throw new Error(`MDX file not found: ${filePath}`);
    }

    return parseArticleSource(fs.readFileSync(filePath, "utf-8"), filePath);
}

// Read src/markdown/<fileName>.mdx, validate its frontmatter, and map it to an Article row.
// Throws ArticleValidationError on invalid input so nothing malformed reaches Supabase.
export default function loadArticleFile(fileName: string): LoadedArticleFile {
    const slugResult = articleSlugSchema.safeParse(fileName);

    if (!slugResult.success) {
        throw new ArticleValidationError(fileName, z.prettifyError(slugResult.error));
    }

    return loadArticleFromPath(path.join(MARKDOWN_DIR, `${slugResult.data}.mdx`));
}
