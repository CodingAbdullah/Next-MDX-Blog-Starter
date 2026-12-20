import Link from "next/link";
import type { Metadata } from "next";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
    title: "Offline | Create Next MDX Blog App",
    robots: { index: false, follow: false },
};

// Fallback served by the service worker when a page is requested offline and not yet cached
export default function OfflinePage(): React.JSX.Element {
    return (
        <div className="min-h-screen flex flex-col bg-background">
            <main id="main-content" className="flex-grow flex items-center justify-center px-4 py-12">
                <div className="glass-card max-w-md p-8 text-center">
                    <WifiOff className="mx-auto mb-4 h-10 w-10 text-green-700 dark:text-green-400" aria-hidden="true" />
                    <h1 className="mb-3 text-2xl font-bold matrix-glow text-green-700 dark:text-green-300">You are offline</h1>
                    <p className="mb-6 text-sm text-green-800/70 dark:text-green-200/80">
                        This page has not been saved for offline reading yet. Articles you have already opened are still available.
                    </p>
                    <div className="flex flex-col gap-2">
                        <Link href="/reading-list" className="text-green-700 dark:text-green-300 underline">Open your reading list</Link>
                        <Link href="/" className="text-green-700 dark:text-green-300 underline">Go to the home page</Link>
                    </div>
                </div>
            </main>
        </div>
    );
}
