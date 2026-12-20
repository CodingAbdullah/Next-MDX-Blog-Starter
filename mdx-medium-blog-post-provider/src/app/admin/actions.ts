"use server";

import { compileMDX } from "next-mdx-remote/rsc";
import rehypeSlug from "rehype-slug";
import { z } from "zod";
import { getMDXComponents } from "../../../mdx-components";
import { assertAdmin } from "@/utils/functions/auth";
import buildArticleRow from "@/utils/functions/crud/buildArticleRow";
import slugifyTitle from "@/utils/functions/content/slugifyTitle";
import { articleSlugSchema } from "@/utils/functions/validation/articleFrontmatterSchema";
import parseArticleSource, { ArticleValidationError } from "@/utils/functions/validation/parseArticleSource";
import { revalidateArticle } from "@/utils/functions/revalidation/revalidateContent";

export type ActionResult<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | { ok: false; message: string };

const MAX_SOURCE_LENGTH = 500_000;

function failure(error: unknown, fallback: string): { ok: false; message: string } {
    if (error instanceof ArticleValidationError || error instanceof z.ZodError) {
        return { ok: false, message: error.message };
    }

    if (error instanceof Error && error.message.startsWith("Unauthorized")) {
        return { ok: false, message: error.message };
    }

    console.error(`[admin] ${fallback}:`, error);
    return { ok: false, message: fallback };
}

// ── Save (create or update) ────────────────────────────────────────────────

const saveSchema = z.object({
    // null when creating a new article
    originalSlug: articleSlugSchema.nullable(),
    // Optional explicit slug; otherwise frontmatter `slug`, otherwise derived from the title
    slug: z.string().trim().max(200),
    source: z.string().min(1, "The article is empty.").max(MAX_SOURCE_LENGTH, "The article is too long."),
    published: z.boolean(),
    // ISO 8601 instant, or null for "publish immediately"
    publishAt: z.iso.datetime({ offset: true }).nullable(),
});

export type SaveArticleInput = z.input<typeof saveSchema>;

export async function saveArticleAction(input: SaveArticleInput): Promise<ActionResult<{ slug: string }>> {
    try {
        const { supabase } = await assertAdmin();
        const parsedInput = saveSchema.parse(input);
        const parsed = parseArticleSource(parsedInput.source, "editor");

        const slug = articleSlugSchema.parse(
            parsedInput.slug || parsed.frontmatter.slug || slugifyTitle(parsed.frontmatter.title)
        );

        if (parsedInput.originalSlug && parsedInput.originalSlug !== slug) {
            return { ok: false, message: "The slug of a saved article cannot be changed (it is the article's URL and history key)." };
        }

        const row = {
            ...(await buildArticleRow(supabase, parsed)),
            // The dashboard's publishing controls are authoritative over frontmatter
            published: parsedInput.published,
            publish_at: parsedInput.publishAt,
        };

        if (parsedInput.originalSlug) {
            const { data, error } = await supabase.from("Article").update(row).eq("slug", slug).select("slug");

            if (error) throw error;
            if (!data || data.length === 0) return { ok: false, message: "Article not found (it may have been deleted)." };
        } else {
            const { error } = await supabase.from("Article").insert([{ slug, ...row }]);

            if (error) {
                if (error.code === "23505") {
                    return { ok: false, message: `An article with the slug "${slug}" already exists.` };
                }
                throw error;
            }
        }

        revalidateArticle(slug);
        return { ok: true, data: { slug } };
    } catch (error: unknown) {
        return failure(error, "Could not save the article.");
    }
}

// ── Delete ─────────────────────────────────────────────────────────────────

export async function deleteArticleAction(slug: string): Promise<ActionResult> {
    try {
        const { supabase } = await assertAdmin();
        const validSlug = articleSlugSchema.parse(slug);
        const { error } = await supabase.from("Article").delete().eq("slug", validSlug);

        if (error) throw error;

        revalidateArticle(validSlug);
        return { ok: true };
    } catch (error: unknown) {
        return failure(error, "Could not delete the article.");
    }
}

// ── Draft / Published toggle ───────────────────────────────────────────────

export async function setPublishedAction(slug: string, published: boolean): Promise<ActionResult> {
    try {
        const { supabase } = await assertAdmin();
        const validSlug = articleSlugSchema.parse(slug);
        const { error } = await supabase.from("Article").update({ published: z.boolean().parse(published) }).eq("slug", validSlug);

        if (error) throw error;

        revalidateArticle(validSlug);
        return { ok: true };
    } catch (error: unknown) {
        return failure(error, "Could not change the publishing status.");
    }
}

// ── Version history rollback ───────────────────────────────────────────────

// Columns a snapshot may restore (never slug, timestamps or the author link, which the trigger manages)
const restorableSnapshotSchema = z.object({
    title: z.string(),
    description: z.string(),
    cover_image_url: z.string(),
    date: z.string(),
    reading_time: z.string(),
    content: z.string(),
    tags: z.array(z.string()).nullable(),
    // Absent from snapshots taken before the column existed
    github_gists: z.array(z.string()).nullable().optional(),
    articleAuthorName: z.string(),
    articleAuthorDescription: z.string(),
    articleAuthorProfileImageURL: z.string(),
    published: z.boolean().optional(),
    publish_at: z.string().nullable().optional(),
    series_id: z.string().nullable().optional(),
    series_order: z.number().int().nullable().optional(),
});

export async function restoreVersionAction(versionId: number): Promise<ActionResult<{ slug: string }>> {
    try {
        const { supabase } = await assertAdmin();
        const id = z.number().int().positive().parse(versionId);

        const { data: version, error: versionError } = await supabase
            .from("article_versions")
            .select("slug, snapshot")
            .eq("id", id)
            .maybeSingle();

        if (versionError) throw versionError;
        if (!version) return { ok: false, message: "Version not found." };

        const slug = articleSlugSchema.parse(version.slug);
        const snapshot = restorableSnapshotSchema.parse(version.snapshot);

        // Restoring is itself an update, so the current state is snapshotted first by the trigger
        const { data: updated, error: updateError } = await supabase.from("Article").update(snapshot).eq("slug", slug).select("slug");

        if (updateError) throw updateError;

        if (!updated || updated.length === 0) {
            // The article was deleted: recreate it from the snapshot
            const { error: insertError } = await supabase.from("Article").insert([{ slug, ...snapshot }]);
            if (insertError) throw insertError;
        }

        revalidateArticle(slug);
        return { ok: true, data: { slug } };
    } catch (error: unknown) {
        return failure(error, "Could not restore that version.");
    }
}

// ── Live preview ───────────────────────────────────────────────────────────

export interface PreviewResult {
    // Rendered MDX (server-compiled; raw MDX never executes in the browser)
    rendered: React.ReactNode | null;
    // Frontmatter validation problems (the body may still render)
    validationError: string | null;
    // MDX syntax error that prevented rendering
    compileError: string | null;
}

export async function renderPreviewAction(source: string): Promise<ActionResult<PreviewResult>> {
    try {
        await assertAdmin();
        const validSource = z.string().max(MAX_SOURCE_LENGTH, "The article is too long to preview.").parse(source);

        let validationError: string | null = null;

        try {
            parseArticleSource(validSource, "editor");
        } catch (error: unknown) {
            validationError = error instanceof Error ? error.message : String(error);
        }

        try {
            const { content } = await compileMDX({
                source: validSource,
                components: getMDXComponents({}),
                options: { parseFrontmatter: true, mdxOptions: { rehypePlugins: [rehypeSlug] } },
            });

            return { ok: true, data: { rendered: content, validationError, compileError: null } };
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            return { ok: true, data: { rendered: null, validationError, compileError: message } };
        }
    } catch (error: unknown) {
        return failure(error, "Could not render the preview.");
    }
}
