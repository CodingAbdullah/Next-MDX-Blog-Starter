import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/utils/constants/SiteConstants";
import { ALLOWED_IMAGE_HOST_SUFFIX } from "../validation/articleFrontmatterSchema";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

// Formats the OG renderer (satori) can decode
const SUPPORTED_IMAGE_TYPES = new Set<string>(["image/png", "image/jpeg", "image/gif"]);
const MAX_COVER_BYTES = 4 * 1024 * 1024;

export interface ArticleOgImageInput {
    title: string;
    description?: string;
    authorName?: string;
    tags?: string[];
    coverImageURL?: string;
}

// Download the cover and inline it as a data URL. Only S3 hosts allowed by next.config.ts are
// fetched (no SSRF), with a timeout and size cap; anything unusable falls back to a plain background.
async function loadCoverImage(url: string | undefined): Promise<string | null> {
    if (!url) return null;

    try {
        const parsed = new URL(url);

        if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(ALLOWED_IMAGE_HOST_SUFFIX)) {
            return null;
        }

        const response = await fetch(parsed, { signal: AbortSignal.timeout(5000) });
        const contentType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";

        if (!response.ok || !SUPPORTED_IMAGE_TYPES.has(contentType)) {
            return null;
        }

        const bytes = await response.arrayBuffer();

        if (bytes.byteLength > MAX_COVER_BYTES) {
            return null;
        }

        return `data:${contentType};base64,${Buffer.from(bytes).toString("base64")}`;
    } catch {
        return null;
    }
}

function truncate(value: string, max: number): string {
    return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

// 1200×630 social card: cover image (darkened) behind the title, author, tags and site name
export default async function renderArticleOgImage(input: ArticleOgImageInput): Promise<ImageResponse> {
    const cover = await loadCoverImage(input.coverImageURL);
    const title = truncate(input.title, 110);
    const tags = (input.tags ?? []).slice(0, 3);

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    position: "relative",
                    backgroundColor: "#020b05",
                    fontFamily: "sans-serif",
                }}
            >
                {cover && (
                    // eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> only
                    <img
                        src={cover}
                        alt=""
                        width={OG_IMAGE_SIZE.width}
                        height={OG_IMAGE_SIZE.height}
                        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }}
                    />
                )}
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        background: cover
                            ? "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.88) 70%)"
                            : "radial-gradient(circle at bottom right, rgba(0,200,0,0.25), transparent 60%)",
                    }}
                />
                <div
                    style={{
                        position: "relative",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "flex-end",
                        width: "100%",
                        height: "100%",
                        padding: "64px 72px",
                        color: "#ffffff",
                    }}
                >
                    {tags.length > 0 && (
                        <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
                            {tags.map((tag) => (
                                <div
                                    key={tag}
                                    style={{
                                        display: "flex",
                                        padding: "6px 16px",
                                        borderRadius: 999,
                                        border: "2px solid rgba(74,222,128,0.8)",
                                        color: "#bbf7d0",
                                        fontSize: 24,
                                    }}
                                >
                                    {truncate(tag, 24)}
                                </div>
                            ))}
                        </div>
                    )}
                    <div style={{ display: "flex", fontSize: title.length > 60 ? 56 : 68, fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
                        {title}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 36, fontSize: 28, color: "#86efac" }}>
                        <div style={{ display: "flex" }}>{input.authorName ? truncate(input.authorName, 40) : ""}</div>
                        <div style={{ display: "flex" }}>{SITE_NAME}</div>
                    </div>
                </div>
            </div>
        ),
        { ...OG_IMAGE_SIZE }
    );
}
