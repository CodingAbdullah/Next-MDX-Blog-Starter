import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/utils/constants";

// Web App Manifest — makes the blog installable; the service worker (public/sw.js) adds offline reading
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: SITE_NAME,
        short_name: "MDX Blog",
        description: "Technical articles written in MDX — installable and readable offline.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#020b05",
        theme_color: "#16a34a",
        categories: ["education", "news", "productivity"],
        icons: [
            { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "/icons/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
