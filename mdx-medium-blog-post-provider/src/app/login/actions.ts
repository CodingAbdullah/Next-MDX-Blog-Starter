"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient, sanitizeRedirectPath } from "@/utils/functions/auth";
import { SITE_URL } from "@/utils/constants";

export interface AuthFormState {
    status: "idle" | "error" | "check-email";
    message: string;
}

const credentialsSchema = z.object({
    email: z.email("Enter a valid email address.").trim().max(254),
    password: z.string().min(8, "Password must be at least 8 characters.").max(72, "Password must be at most 72 characters."),
    next: z.string().optional(),
});

function readCredentials(formData: FormData): z.ZodSafeParseResult<z.infer<typeof credentialsSchema>> {
    return credentialsSchema.safeParse({
        email: formData.get("email"),
        password: formData.get("password"),
        next: formData.get("next") ?? undefined,
    });
}

// Email + password sign-in through Supabase Auth; the session lands in httpOnly cookies
export async function signIn(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
    const parsed = readCredentials(formData);

    if (!parsed.success) {
        return { status: "error", message: parsed.error.issues[0]?.message ?? "Invalid credentials." };
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });

    if (error) {
        // Deliberately generic: never reveal whether the email exists
        return { status: "error", message: "Incorrect email or password, or the email is not confirmed yet." };
    }

    redirect(sanitizeRedirectPath(parsed.data.next, "/account"));
}

// Account creation; Supabase emails a confirmation link that lands on /auth/confirm
export async function signUp(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
    const parsed = readCredentials(formData);

    if (!parsed.success) {
        return { status: "error", message: parsed.error.issues[0]?.message ?? "Invalid details." };
    }

    const supabase = await createSupabaseServerClient();
    const next = sanitizeRedirectPath(parsed.data.next, "/account");

    const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { emailRedirectTo: `${SITE_URL}/auth/confirm?next=${encodeURIComponent(next)}` },
    });

    if (error) {
        return { status: "error", message: error.message };
    }

    // Email confirmation disabled in the Supabase project: the user is signed in immediately
    if (data.session) {
        redirect(next);
    }

    return { status: "check-email", message: "Check your inbox for a confirmation link to finish creating your account." };
}
