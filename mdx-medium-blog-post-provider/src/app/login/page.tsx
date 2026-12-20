import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";
import { getAuthSession, sanitizeRedirectPath } from "@/utils/functions/auth";

export const metadata: Metadata = {
    title: "Sign In | Create Next MDX Blog App",
    description: "Sign in to sync your reading list and access the admin dashboard.",
    robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
    "confirm-failed": "That confirmation link is invalid or has expired. Please sign in or create your account again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }): Promise<React.JSX.Element> {
    const { next: rawNext, error } = await searchParams;
    const next = sanitizeRedirectPath(rawNext, "/account");
    const { user } = await getAuthSession();

    if (user) {
        redirect(next);
    }

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <main id="main-content" className="flex-grow px-4 py-8 sm:py-12">
                <div className="max-w-md mx-auto">
                    <header className="mb-6 text-center">
                        <h1 className="text-2xl sm:text-3xl font-bold mb-3 matrix-glow text-green-700 dark:text-green-300">Welcome</h1>
                        <p className="text-sm text-green-800/70 dark:text-green-200/80">
                            Sign in to sync your reading list across devices.
                        </p>
                    </header>

                    {error && ERROR_MESSAGES[error] && (
                        <p role="alert" className="mb-4 rounded-md border border-red-500/40 p-3 text-sm text-red-600 dark:text-red-400">
                            {ERROR_MESSAGES[error]}
                        </p>
                    )}

                    <AuthForm next={next} />

                    <div className="mt-8 text-center">
                        <Link href="/" className="text-sm text-green-700 dark:text-green-300 hover:underline">← Back to home</Link>
                    </div>
                </div>
            </main>
        </div>
    );
}
