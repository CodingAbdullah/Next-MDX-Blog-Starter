import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import getSupabaseConfig from "../supabase_client/SupabaseConfig";

// Cookie-backed Supabase client acting as the signed-in user (Server Components,
// Server Actions and Route Handlers). Every query runs under the user's JWT, so RLS
// decides what they can read or write — admin rights are never granted in app code alone.
export default async function createSupabaseServerClient(): Promise<SupabaseClient> {
    const cookieStore = await cookies();
    const { url, anonKey } = getSupabaseConfig();

    return createServerClient(url, anonKey, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    for (const { name, value, options } of cookiesToSet) {
                        cookieStore.set(name, value, options);
                    }
                } catch {
                    // Called from a Server Component, where cookies are read-only.
                    // The proxy refreshes the session cookie on the next request instead.
                }
            },
        },
    });
}
