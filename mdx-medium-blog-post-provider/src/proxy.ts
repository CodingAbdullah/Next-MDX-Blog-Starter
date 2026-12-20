import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import getSupabaseConfig from "@/utils/functions/supabase_client/SupabaseConfig";

// Refreshes the Supabase Auth session cookie before authenticated routes render.
// Server Components cannot write cookies, so an expiring access token is rotated here.
// Scoped by `matcher` to the routes that use auth, so public article pages pay no cost.
export async function proxy(request: NextRequest): Promise<NextResponse> {
    let response = NextResponse.next({ request });
    const { url, anonKey } = getSupabaseConfig();

    const supabase = createServerClient(url, anonKey, {
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(cookiesToSet) {
                for (const { name, value } of cookiesToSet) {
                    request.cookies.set(name, value);
                }

                response = NextResponse.next({ request });

                for (const { name, value, options } of cookiesToSet) {
                    response.cookies.set(name, value, options);
                }
            },
        },
    });

    // Must run immediately after client creation: validates and, if needed, refreshes the session
    await supabase.auth.getUser();

    return response;
}

export const config = {
    matcher: [
        "/admin/:path*",
        "/account/:path*",
        "/login",
        "/api/admin/:path*",
        "/api/bookmarks/:path*",
        "/api/preview/:path*",
    ],
};
