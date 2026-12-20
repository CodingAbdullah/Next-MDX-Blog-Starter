import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { BookMarked, LayoutDashboard, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAuthSession } from "@/utils/functions/auth";

export const metadata: Metadata = {
    title: "Account | Create Next MDX Blog App",
    robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }): Promise<React.JSX.Element> {
    const { user, isAdmin } = await getAuthSession();
    const { error } = await searchParams;

    if (!user) {
        redirect("/login?next=/account");
    }

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <main id="main-content" className="flex-grow px-4 py-8 sm:py-12">
                <div className="max-w-md mx-auto">
                    <h1 className="mb-6 text-center text-2xl sm:text-3xl font-bold matrix-glow text-green-700 dark:text-green-300">Your account</h1>

                    {error === "not-admin" && (
                        <p role="alert" className="mb-4 rounded-md border border-red-500/40 p-3 text-sm text-red-600 dark:text-red-400">
                            Your account does not have admin access. An existing admin must add you to the admin_users table.
                        </p>
                    )}

                    <div className="glass-card p-6 flex flex-col gap-4">
                        <p className="text-sm text-green-800/80 dark:text-green-200/80">
                            Signed in as <strong className="break-all">{user.email}</strong>
                            {isAdmin && <span className="ml-2 rounded bg-green-600 px-1.5 py-0.5 text-xs text-white">Admin</span>}
                        </p>

                        <Link href="/reading-list" className="inline-flex items-center gap-2 text-green-700 dark:text-green-300 hover:underline">
                            <BookMarked className="h-4 w-4" aria-hidden="true" /> Reading list
                        </Link>

                        {isAdmin && (
                            <Link href="/admin" className="inline-flex items-center gap-2 text-green-700 dark:text-green-300 hover:underline">
                                <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Admin dashboard
                            </Link>
                        )}

                        <form action="/auth/signout" method="post">
                            <Button type="submit" variant="outline" className="w-full border-green-500/40 text-green-700 dark:text-green-300">
                                <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
                            </Button>
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
}
