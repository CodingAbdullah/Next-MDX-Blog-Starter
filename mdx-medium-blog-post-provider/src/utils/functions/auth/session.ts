import { cache } from "react";
import { redirect } from "next/navigation";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import createSupabaseServerClient from "./createSupabaseServerClient";

export interface AuthSession {
    supabase: SupabaseClient;
    user: User | null;
    isAdmin: boolean;
}

// Resolve the current user and whether they are an admin, once per request.
// getUser() re-validates the JWT with Supabase Auth (getSession() alone trusts the cookie).
export const getAuthSession = cache(async (): Promise<AuthSession> => {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        return { supabase, user: null, isAdmin: false };
    }

    const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");

    if (adminError) {
        console.error("Could not resolve admin status:", adminError.message);
    }

    return { supabase, user: data.user, isAdmin: isAdmin === true };
});

// Only accept same-site relative paths as post-login destinations (prevents open redirects)
export function sanitizeRedirectPath(value: unknown, fallback: string = "/"): string {
    // Control characters and whitespace are stripped by browsers ("/\t/evil.com" -> "//evil.com")
    if (typeof value !== "string" || value.length > 512 || !value.startsWith("/") || /[\u0000- \u007f\\]/.test(value)) {
        return fallback;
    }

    // Resolve against a placeholder origin: anything that escapes it (e.g. "//evil.com") is rejected
    try {
        const resolved = new URL(value, "http://same-origin.invalid");

        if (resolved.origin !== "http://same-origin.invalid") {
            return fallback;
        }

        return `${resolved.pathname}${resolved.search}${resolved.hash}`;
    } catch {
        return fallback;
    }
}

// Guard for admin pages: redirects signed-out users to /login and non-admins to the home page
export async function requireAdmin(nextPath: string = "/admin"): Promise<AuthSession & { user: User }> {
    const session = await getAuthSession();

    if (!session.user) {
        redirect(`/login?next=${encodeURIComponent(sanitizeRedirectPath(nextPath, "/admin"))}`);
    }

    if (!session.isAdmin) {
        redirect("/account?error=not-admin");
    }

    return { ...session, user: session.user };
}

// Guard for Server Actions / Route Handlers: throws instead of redirecting
export async function assertAdmin(): Promise<AuthSession & { user: User }> {
    const session = await getAuthSession();

    if (!session.user || !session.isAdmin) {
        throw new Error("Unauthorized: admin access required.");
    }

    return { ...session, user: session.user };
}
