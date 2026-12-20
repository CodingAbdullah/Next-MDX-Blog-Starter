import { NextResponse, type NextRequest } from "next/server";
import { draftMode } from "next/headers";
import { createSupabaseServerClient } from "@/utils/functions/auth";
import { isSameOrigin } from "@/utils/functions/security/rateLimit";

// POST /auth/signout — ends the Supabase session (and any preview session), then goes home.
// POST + same-origin check so a third-party page cannot sign readers out.
export async function POST(request: NextRequest): Promise<NextResponse> {
    if (!isSameOrigin(request)) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    (await draftMode()).disable();

    return NextResponse.redirect(new URL("/", request.nextUrl.origin), { status: 303 });
}
