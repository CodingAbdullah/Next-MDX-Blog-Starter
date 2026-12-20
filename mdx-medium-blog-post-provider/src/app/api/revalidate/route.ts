import { timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { revalidateArticleListings } from "@/utils/functions/revalidation/revalidateContent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Accepts either secret: CRON_SECRET (sent automatically by Vercel Cron) or REVALIDATE_SECRET
// (for Supabase Database Webhooks, GitHub Actions or any external scheduler).
function configuredSecrets(): string[] {
    return [process.env.CRON_SECRET, process.env.REVALIDATE_SECRET]
        .map((secret) => secret?.trim() ?? "")
        .filter((secret) => secret.length >= 16);
}

function safeEqual(a: string, b: string): boolean {
    const left = Buffer.from(a);
    const right = Buffer.from(b);
    return left.length === right.length && timingSafeEqual(left, right);
}

function isAuthorized(request: NextRequest): boolean {
    const header = request.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
    return token.length > 0 && configuredSecrets().some((secret) => safeEqual(token, secret));
}

async function handle(request: NextRequest): Promise<NextResponse> {
    if (configuredSecrets().length === 0) {
        return NextResponse.json({ ok: false, message: "Revalidation is not configured (set CRON_SECRET or REVALIDATE_SECRET, 16+ chars)." }, { status: 503 });
    }

    if (!isAuthorized(request)) {
        return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
    }

    revalidateArticleListings();

    return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}

// GET /api/revalidate — Vercel Cron (see vercel.json) refreshes listings so scheduled posts appear
export async function GET(request: NextRequest): Promise<NextResponse> {
    return handle(request);
}

// POST /api/revalidate — webhook trigger (e.g. a Supabase Database Webhook on the Article table)
export async function POST(request: NextRequest): Promise<NextResponse> {
    return handle(request);
}
