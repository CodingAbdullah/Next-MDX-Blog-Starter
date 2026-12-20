import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/utils/functions/auth";
import { isSameOrigin } from "@/utils/functions/security/rateLimit";
import { MAX_BOOKMARK_SYNC, bookmarkSchema, type Bookmark, type BookmarksApiResponse } from "@/utils/types/BookmarkType";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface BookmarkRow {
    slug: string;
    title: string;
    path: string;
    created_at: string;
}

const postSchema = z.object({ bookmarks: z.array(bookmarkSchema).min(1).max(MAX_BOOKMARK_SYNC) });
const deleteSchema = z.object({ slug: z.string().trim().min(1).max(200) });

const fail = (message: string, status: number, reason?: "unauthenticated"): NextResponse<BookmarksApiResponse> =>
    NextResponse.json<BookmarksApiResponse>({ ok: false, message, reason }, { status });

// GET /api/bookmarks — the signed-in user's reading list (RLS limits rows to their own)
export async function GET(): Promise<NextResponse<BookmarksApiResponse>> {
    const { supabase, user } = await getAuthSession();

    if (!user) {
        return fail("Sign in to sync your reading list.", 401, "unauthenticated");
    }

    const { data, error } = await supabase
        .from("bookmarks")
        .select("slug, title, path, created_at")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("[bookmarks] fetch failed:", error.message);
        return fail("Could not load your reading list.", 500);
    }

    const bookmarks: Bookmark[] = ((data ?? []) as BookmarkRow[]).map((row) => ({
        slug: row.slug,
        title: row.title,
        path: row.path,
        savedAt: new Date(row.created_at).toISOString(),
    }));

    return NextResponse.json<BookmarksApiResponse>({ ok: true, bookmarks }, { headers: { "Cache-Control": "private, no-store" } });
}

// POST /api/bookmarks { bookmarks: Bookmark[] } — save (upsert) one or many bookmarks
export async function POST(req: NextRequest): Promise<NextResponse<BookmarksApiResponse>> {
    if (!isSameOrigin(req)) {
        return fail("Forbidden.", 403);
    }

    const { supabase, user } = await getAuthSession();

    if (!user) {
        return fail("Sign in to sync your reading list.", 401, "unauthenticated");
    }

    let body: unknown;

    try {
        body = await req.json();
    } catch {
        return fail("Invalid request body.", 400);
    }

    const parsed = postSchema.safeParse(body);

    if (!parsed.success) {
        return fail("Invalid bookmarks.", 400);
    }

    const rows = parsed.data.bookmarks.map((bookmark) => ({
        user_id: user.id,
        slug: bookmark.slug,
        title: bookmark.title,
        path: bookmark.path,
        created_at: bookmark.savedAt,
    }));

    const { error } = await supabase.from("bookmarks").upsert(rows, { onConflict: "user_id,slug" });

    if (error) {
        console.error("[bookmarks] save failed:", error.message);
        return fail("Could not save your bookmark.", 500);
    }

    return NextResponse.json<BookmarksApiResponse>({ ok: true });
}

// DELETE /api/bookmarks { slug } — remove a bookmark
export async function DELETE(req: NextRequest): Promise<NextResponse<BookmarksApiResponse>> {
    if (!isSameOrigin(req)) {
        return fail("Forbidden.", 403);
    }

    const { supabase, user } = await getAuthSession();

    if (!user) {
        return fail("Sign in to sync your reading list.", 401, "unauthenticated");
    }

    let body: unknown;

    try {
        body = await req.json();
    } catch {
        return fail("Invalid request body.", 400);
    }

    const parsed = deleteSchema.safeParse(body);

    if (!parsed.success) {
        return fail("Invalid slug.", 400);
    }

    const { error } = await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("slug", parsed.data.slug);

    if (error) {
        console.error("[bookmarks] delete failed:", error.message);
        return fail("Could not remove your bookmark.", 500);
    }

    return NextResponse.json<BookmarksApiResponse>({ ok: true });
}
