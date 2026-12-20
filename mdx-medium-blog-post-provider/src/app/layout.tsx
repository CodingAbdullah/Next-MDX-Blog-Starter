import "@/app/globals.css";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import ThemeProvider from "@/components/ThemeProvider";
import ThemeToggle from "@/components/ThemeToggle";
import ThemedToaster from "@/components/ThemedToaster";
import SkipToContent from "@/components/SkipToContent";
import ContrastScript from "@/components/ContrastScript";
import ContrastToggle from "@/components/ContrastToggle";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { SITE_URL } from "@/utils/constants";

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: "#16a34a",
};

// RSS auto-discovery — surfaces /feed.xml to feed readers on every page
export const metadata: Metadata = {
    // Resolves relative Open Graph image URLs (opengraph-image.tsx) against the public origin
    metadataBase: new URL(SITE_URL),
    alternates: {
        types: {
            "application/rss+xml": "/feed.xml",
        },
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body>
                <ContrastScript />
                <ThemeProvider>
                    <SkipToContent />
                    <Analytics mode="production" />
                    <ContrastToggle />
                    <ThemeToggle />
                    {children}
                    <ThemedToaster />
                    <ServiceWorkerRegister />
                </ThemeProvider>
            </body>
        </html>
    );
}
