import { NextResponse, type NextRequest } from "next/server";
import { draftMode } from "next/headers";
import { articleSlugSchema } from "@/utils/functions/validation/articleFrontmatterSchema";
import { getAuthSession } from "@/utils/functions/auth";

// GET /api/preview/[slug] — enables Next.js Draft Mode for a signed-in admin and opens the
// article, including drafts and scheduled posts. Non-admins are sent to sign in.
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }): Promise<NextResponse> {
    const slug = articleSlugSchema.safeParse((await params).slug);

    if (!slug.success) {
        return new NextResponse("Invalid slug", { status: 400 });
    }

    const articlePath = `/dynamic/${encodeURIComponent(slug.data)}`;
    const { user, isAdmin } = await getAuthSession();

    if (!user || !isAdmin) {
        const loginUrl = new URL("/login", request.nextUrl.origin);
        loginUrl.searchParams.set("next", `/api/preview/${encodeURIComponent(slug.data)}`);
        return NextResponse.redirect(loginUrl);
    }

    (await draftMode()).enable();

    return NextResponse.redirect(new URL(articlePath, request.nextUrl.origin));
}
