import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchReactionCounts, reactToArticle } from "@/utils/functions";
import type { ReactionCounts } from "@/utils/functions/rpc/reactions";
import { REACTION_TYPES } from "@/utils/constants/ReactionConstants";
import { createRateLimiter, getClientIp, isSameOrigin } from "@/utils/functions/security/rateLimit";

export const runtime = "nodejs";

type ReactionsResponse = { ok: true; counts: ReactionCounts } | { ok: true; count: number } | { ok: false; message: string };

const slugSchema = z.string().trim().min(1).max(200);

const bodySchema = z.object({
    reaction: z.enum(REACTION_TYPES),
    action: z.enum(["add", "remove"]),
});

// 30 reaction toggles per minute per IP
const limiter = createRateLimiter(30, 60_000);

const fail = (message: string, status: number): NextResponse<ReactionsResponse> =>
    NextResponse.json<ReactionsResponse>({ ok: false, message }, { status });

// GET /api/reactions/[slug] — current counts for every reaction type
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }): Promise<NextResponse<ReactionsResponse>> {
    const slug = slugSchema.safeParse((await params).slug);

    if (!slug.success) {
        return fail("Invalid slug.", 400);
    }

    const counts = await fetchReactionCounts(slug.data);

    return NextResponse.json<ReactionsResponse>({ ok: true, counts }, { headers: { "Cache-Control": "no-store" } });
}

// POST /api/reactions/[slug] { reaction, action } — add or remove one reaction
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }): Promise<NextResponse<ReactionsResponse>> {
    if (!isSameOrigin(req)) {
        return fail("Forbidden.", 403);
    }

    if (limiter.isLimited(getClientIp(req))) {
        return fail("Too many reactions — please slow down.", 429);
    }

    const slug = slugSchema.safeParse((await params).slug);

    if (!slug.success) {
        return fail("Invalid slug.", 400);
    }

    let body: unknown;

    try {
        body = await req.json();
    } catch {
        return fail("Invalid request body.", 400);
    }

    const parsed = bodySchema.safeParse(body);

    if (!parsed.success) {
        return fail("Invalid reaction.", 400);
    }

    try {
        const count = await reactToArticle(slug.data, parsed.data.reaction, parsed.data.action === "add" ? 1 : -1);
        return NextResponse.json<ReactionsResponse>({ ok: true, count });
    } catch (error: unknown) {
        console.error("[reactions]", error instanceof Error ? error.message : error);
        return fail("Could not save your reaction.", 500);
    }
}
