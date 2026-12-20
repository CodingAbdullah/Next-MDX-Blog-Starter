import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient, sanitizeRedirectPath } from "@/utils/functions/auth";

const OTP_TYPES = new Set<EmailOtpType>(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

// GET /auth/confirm — completes email confirmation from the Supabase email link.
// Supports both the PKCE `code` link (default template) and the `token_hash` template.
export async function GET(request: NextRequest): Promise<NextResponse> {
    const { searchParams } = request.nextUrl;
    const next = sanitizeRedirectPath(searchParams.get("next"), "/account");
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const type = searchParams.get("type");

    const supabase = await createSupabaseServerClient();
    let confirmed = false;

    if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        confirmed = !error;
    } else if (tokenHash && type && OTP_TYPES.has(type as EmailOtpType)) {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType });
        confirmed = !error;
    }

    const destination = confirmed ? next : "/login?error=confirm-failed";
    return NextResponse.redirect(new URL(destination, request.nextUrl.origin));
}
