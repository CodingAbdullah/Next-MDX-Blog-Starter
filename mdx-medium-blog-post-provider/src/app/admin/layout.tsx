import Link from "next/link";
import type { Metadata } from "next";
import { FilePlus2, LayoutDashboard, LogOut } from "lucide-react";
import { requireAdmin } from "@/utils/functions/auth";

export const metadata: Metadata = {
    title: "Admin | Create Next MDX Blog App",
    robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Every /admin route is server-guarded here; actions and API routes re-check independently
export default async function AdminLayout({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
    const { user } = await requireAdmin("/admin");

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <header className="border-b border-green-500/20 px-4 py-3 pr-28">
                <nav aria-label="Admin" className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                    <Link href="/admin" className="inline-flex items-center gap-1.5 font-semibold text-green-700 dark:text-green-300">
                        <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Dashboard
                    </Link>
                    <Link href="/admin/articles/new" className="inline-flex items-center gap-1.5 text-green-700 dark:text-green-300 hover:underline">
                        <FilePlus2 className="h-4 w-4" aria-hidden="true" /> New article
                    </Link>
                    <span className="ml-auto truncate text-xs text-green-700/70 dark:text-green-300/70">{user.email}</span>
                    <form action="/auth/signout" method="post">
                        <button type="submit" className="inline-flex items-center gap-1.5 text-green-700 dark:text-green-300 hover:underline">
                            <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
                        </button>
                    </form>
                </nav>
            </header>
            <main id="main-content" className="flex-grow px-4 py-6">
                <div className="mx-auto max-w-7xl">{children}</div>
            </main>
        </div>
    );
}
