import fs from "fs";
import path from "path";
import { articleSlugSchema } from "@/utils/functions/validation/articleFrontmatterSchema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MARKDOWN_DIR = path.join(process.cwd(), "src", "markdown");
const HEARTBEAT_MS = 25_000;

// GET /api/dev/mdx-watch?slug=<slug> — Server-Sent Events stream that emits "change" whenever
// src/markdown/<slug>.mdx is saved. Development only: returns 404 in every other environment.
export async function GET(request: Request): Promise<Response> {
    if (process.env.NODE_ENV !== "development") {
        return new Response("Not Found", { status: 404 });
    }

    const slug = articleSlugSchema.safeParse(new URL(request.url).searchParams.get("slug") ?? "");

    if (!slug.success) {
        return new Response("Invalid slug", { status: 400 });
    }

    const fileName = `${slug.data}.mdx`;
    const encoder = new TextEncoder();
    let cleanup = (): void => {};

    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            let debounce: ReturnType<typeof setTimeout> | null = null;
            const send = (chunk: string): void => {
                try {
                    controller.enqueue(encoder.encode(chunk));
                } catch {
                    cleanup();
                }
            };

            const watcher = fs.watch(MARKDOWN_DIR, (_event, changedFile) => {
                if (changedFile?.toString() !== fileName) return;
                // Editors emit several events per save; coalesce them
                if (debounce) clearTimeout(debounce);
                debounce = setTimeout(() => send(`event: change\ndata: ${slug.data}\n\n`), 120);
            });

            const heartbeat = setInterval(() => send(": keep-alive\n\n"), HEARTBEAT_MS);

            cleanup = (): void => {
                if (debounce) clearTimeout(debounce);
                clearInterval(heartbeat);
                watcher.close();
                try {
                    controller.close();
                } catch {
                    // Already closed
                }
            };

            request.signal.addEventListener("abort", () => cleanup());
            send("retry: 2000\n\n");
        },
        cancel() {
            cleanup();
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
        },
    });
}
