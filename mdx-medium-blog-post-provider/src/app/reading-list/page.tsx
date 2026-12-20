import Link from "next/link";
import type { Metadata } from "next";
import ReadingList from "@/components/ReadingList";

export const metadata: Metadata = {
    title: "Reading List | Create Next MDX Blog App",
    description: "Articles you saved for later.",
    robots: { index: false, follow: false },
};

// Static shell — the list itself lives in localStorage and, when signed in, Supabase
export default function ReadingListPage(): React.JSX.Element {
    return (
        <div className="min-h-screen flex flex-col bg-background">
            <main id="main-content" className="flex-grow px-4 py-8 sm:py-12">
                <div className="max-w-2xl mx-auto">
                    <header className="mb-6 text-center">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 matrix-glow text-green-700 dark:text-green-300">
                            Reading List
                        </h1>
                        <p className="text-sm sm:text-base text-green-800/70 dark:text-green-200/80">Articles you saved for later.</p>
                    </header>

                    <ReadingList />

                    <div className="mt-10 sm:mt-12 text-center">
                        <Link href="/" className="text-sm sm:text-base text-green-700 dark:text-green-300 hover:underline">
                            ← Back to home
                        </Link>
                    </div>
                </div>
            </main>
        </div>
    );
}
