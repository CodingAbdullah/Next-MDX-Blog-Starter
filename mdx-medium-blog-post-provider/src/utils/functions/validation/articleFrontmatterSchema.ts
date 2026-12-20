import { z } from "zod";
import slugifyTag from "../tags/slugifyTag";

// Hostname suffix accepted for article images.
// Keep in sync with `images.remotePatterns` in next.config.ts — an image hosted
// anywhere else would fail to render through next/image at runtime.
export const ALLOWED_IMAGE_HOST_SUFFIX = ".s3.us-east-2.amazonaws.com";

// Article slugs double as MDX filenames, so restrict them to a safe character set
// (also prevents path traversal such as "../secrets").
export const articleSlugSchema = z
    .string()
    .trim()
    .regex(
        /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
        "Slug may only contain letters, numbers, hyphens, and underscores, and must start with a letter or number."
    )
    .max(200, "Slug must be at most 200 characters.");

// Error map that distinguishes a missing field from a wrongly-typed one
const fieldError = (field: string, expected: string) =>
    (issue: { input: unknown }): string =>
        issue.input === undefined ? `${field} is required.` : `${field} must be ${expected}.`;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Rejects strings that match YYYY-MM-DD but are not real calendar dates (e.g. 2025-02-30)
const isRealCalendarDate = (value: string): boolean => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

// gray-matter (js-yaml) turns unquoted YAML dates into Date objects, while quoted
// dates stay strings. Accept both and normalize to "YYYY-MM-DD" for the DATE column.
const publishedAtSchema = z
    .union([z.date(), z.string().trim()], { error: fieldError("publishedAt", "a date in YYYY-MM-DD format") })
    .transform((value: Date | string): string => {
        if (value instanceof Date) {
            return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
        }
        return value;
    })
    .pipe(
        z
            .string()
            .regex(ISO_DATE_PATTERN, "publishedAt must be a date in YYYY-MM-DD format.")
            .refine(isRealCalendarDate, "publishedAt must be a valid calendar date.")
    );

// Accepts a YAML timestamp (parsed to Date by gray-matter) or any ISO 8601 date-time string;
// normalised to a full UTC ISO string for the TIMESTAMPTZ column
const publishAtSchema = z
    .union([z.date(), z.string().trim().min(1)], { error: fieldError("publishAt", "an ISO 8601 date-time") })
    .transform((value: Date | string, context): string => {
        const parsed = value instanceof Date ? value : new Date(value);

        if (Number.isNaN(parsed.getTime()) || (typeof value === "string" && !/^\d{4}-\d{2}-\d{2}/.test(value))) {
            context.addIssue({ code: "custom", message: "publishAt must be an ISO 8601 date-time, e.g. 2026-12-24T09:00:00Z." });
            return z.NEVER;
        }

        return parsed.toISOString();
    });

// Series slugs: lowercase letters, digits and hyphens (matches ensure_series() in createSeriesTable.sql)
export const seriesSlugSchema = z
    .string({ error: fieldError("series", "a series slug") })
    .trim()
    .regex(/^[a-z0-9][a-z0-9-]*$/, "series must be a lowercase slug such as \"react-deep-dive\".")
    .max(200, "series must be at most 200 characters.");

const imageUrlSchema = (field: string) =>
    z
        .url({ protocol: /^https$/, error: fieldError(field, "a valid https URL") })
        .refine(
            (value: string): boolean => new URL(value).hostname.endsWith(ALLOWED_IMAGE_HOST_SUFFIX),
            `${field} must be hosted on S3 (*${ALLOWED_IMAGE_HOST_SUFFIX}) to match next.config.ts.`
        );

const tagsSchema = z
    .array(
        z
            .string({ error: fieldError("Each tag", "a string") })
            .trim()
            .min(1, "Tags cannot be empty.")
            .max(50, "Each tag must be at most 50 characters.")
            .refine((tag: string): boolean => slugifyTag(tag).length > 0, "Each tag must contain at least one letter or number."),
        { error: fieldError("tags", "an array of strings") }
    )
    .min(1, "At least one tag is required.")
    .max(10, "At most 10 tags are allowed.")
    .refine(
        (tags: string[]): boolean => new Set(tags.map(slugifyTag)).size === tags.length,
        "Tags must be unique (comparison ignores case and punctuation)."
    );

// Frontmatter contract for every MDX article written to the Article table.
// Strict: unknown keys are rejected so typos (e.g. `tag:` instead of `tags:`) fail loudly.
export const articleFrontmatterSchema = z.strictObject({
    // Required fields
    title: z.string({ error: fieldError("title", "a string") }).trim().min(1, "title is required.").max(200, "title must be at most 200 characters."),
    description: z
        .string({ error: fieldError("description", "a string") })
        .trim()
        .min(1, "description is required.")
        .max(300, "description must be at most 300 characters."),
    publishedAt: publishedAtSchema,
    author: z.string({ error: fieldError("author", "a string") }).trim().min(1, "author is required.").max(100, "author must be at most 100 characters."),
    tags: tagsSchema,
    image: imageUrlSchema("image"),

    // Optional fields
    // Falls back to ArticleAuthorInfoList when omitted
    authorDescription: z.string().trim().min(1).max(200, "authorDescription must be at most 200 characters.").optional(),
    authorImage: imageUrlSchema("authorImage").optional(),
    // Computed from the article body when omitted
    readingTime: z
        .string()
        .trim()
        .regex(/^\d+ min read$/, 'readingTime must look like "5 min read".')
        .optional(),
    githubGists: z.array(z.string().trim().min(1, "githubGists entries cannot be empty.")).default([]),
    // Overrides the slug otherwise derived from the filename (CLI) or the title (bulk import, --slug-from-title)
    slug: articleSlugSchema.optional(),
    // Draft / Published toggle — omitted means "leave the database default" (published)
    published: z.boolean({ error: fieldError("published", "true or false") }).optional(),
    // Scheduled publishing — the article stays hidden until this moment (ISO 8601, e.g. 2026-12-24T09:00:00Z)
    publishAt: publishAtSchema.optional(),
    // Article series membership (series slug + 1-based position)
    series: seriesSlugSchema.optional(),
    seriesOrder: z.number({ error: fieldError("seriesOrder", "a positive whole number") }).int().positive().max(1000).optional(),
}).refine(
    (frontmatter): boolean => (frontmatter.series === undefined) === (frontmatter.seriesOrder === undefined),
    { message: "series and seriesOrder must be provided together.", path: ["seriesOrder"] }
);

// Raw frontmatter shape as authored (before defaults/transforms)
export type ArticleFrontmatterInput = z.input<typeof articleFrontmatterSchema>;

// Validated, normalized frontmatter
export type ArticleFrontmatter = z.output<typeof articleFrontmatterSchema>;
