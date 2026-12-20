import { NextResponse, type NextRequest } from "next/server";
import { draftMode } from "next/headers";
import { sanitizeRedirectPath } from "@/utils/functions/auth";

// GET /api/preview/disable?redirect=/dynamic/slug — leaves Draft Mode and returns to the page
export async function GET(request: NextRequest): Promise<NextResponse> {
    (await draftMode()).disable();

    const destination = sanitizeRedirectPath(request.nextUrl.searchParams.get("redirect"), "/admin");
    return NextResponse.redirect(new URL(destination, request.nextUrl.origin));
}
