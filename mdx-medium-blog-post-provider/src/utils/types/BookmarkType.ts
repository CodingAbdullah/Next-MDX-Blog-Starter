import { z } from "zod";

// One saved article in a reader's reading list (localStorage and the Supabase bookmarks table)
export const bookmarkSchema = z.object({
    slug: z.string().trim().min(1).max(200),
    title: z.string().trim().min(1).max(300),
    // Site-relative path of the article page — never an external URL
    path: z.string().trim().max(400).regex(/^\/[A-Za-z0-9/_%.-]*$/, "path must be a site-relative path"),
    savedAt: z.iso.datetime({ offset: true }),
});

export type Bookmark = z.infer<typeof bookmarkSchema>;

export const BOOKMARK_STORAGE_KEY = "reading-list:v1";

// Upper bound on a single sync upload
export const MAX_BOOKMARK_SYNC = 200;

export type BookmarksApiResponse =
    | { ok: true; bookmarks: Bookmark[] }
    | { ok: true }
    | { ok: false; message: string; reason?: "unauthenticated" };
