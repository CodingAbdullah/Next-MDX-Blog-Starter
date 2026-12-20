import { ImageResponse } from "next/og";

// PWA icons rendered at build time with next/og — no binary assets to maintain
const VARIANTS = {
    "192": { size: 192, maskable: false },
    "512": { size: 512, maskable: false },
    "maskable-512": { size: 512, maskable: true },
} as const;

type Variant = keyof typeof VARIANTS;

export const dynamic = "force-static";

export function generateStaticParams(): { variant: Variant }[] {
    return (Object.keys(VARIANTS) as Variant[]).map((variant) => ({ variant }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ variant: string }> }): Promise<Response> {
    const { variant } = await params;

    if (!(variant in VARIANTS)) {
        return new Response("Not Found", { status: 404 });
    }

    const { size, maskable } = VARIANTS[variant as Variant];
    // Maskable icons keep the glyph inside the 80% safe zone
    const glyphSize = Math.round(size * (maskable ? 0.42 : 0.5));

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#020b05",
                    borderRadius: maskable ? 0 : Math.round(size * 0.18),
                    color: "#4ade80",
                    fontSize: glyphSize,
                    fontWeight: 700,
                    fontFamily: "monospace",
                }}
            >
                {"</>"}
            </div>
        ),
        { width: size, height: size }
    );
}
