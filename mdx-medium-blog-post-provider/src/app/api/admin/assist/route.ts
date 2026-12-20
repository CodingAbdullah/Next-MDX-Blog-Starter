import { streamText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import { getAuthSession } from "@/utils/functions/auth";
import { createRateLimiter, isSameOrigin } from "@/utils/functions/security/rateLimit";
import { AI_WRITING_CONFIG, AI_WRITING_MODES, type AiWritingMode } from "@/utils/constants/AiWritingConfig";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Long-form generations can take a while
export const maxDuration = 300;

const requestSchema = z
    .object({
        mode: z.enum(Object.keys(AI_WRITING_MODES) as [AiWritingMode, ...AiWritingMode[]]),
        source: z.string().max(500_000),
        selection: z.string().max(AI_WRITING_CONFIG.maxSourceChars).default(""),
        instruction: z.string().trim().max(AI_WRITING_CONFIG.maxInstructionChars).default(""),
    })
    .refine((body) => body.mode !== "custom" || body.instruction.length > 0, {
        message: "A custom instruction is required.",
        path: ["instruction"],
    })
    .refine((body) => body.mode !== "expand" || body.selection.trim().length > 0, {
        message: "Select some text to expand.",
        path: ["selection"],
    });

// 20 generations per minute per admin
const limiter = createRateLimiter(20, 60_000);

// Keep the beginning and end of very long articles so the model sees the structure and where it stops
function clipSource(source: string): string {
    const max = AI_WRITING_CONFIG.maxSourceChars;
    if (source.length <= max) return source;
    const half = Math.floor(max / 2);
    return `${source.slice(0, half)}\n\n[… ${source.length - max} characters omitted …]\n\n${source.slice(-half)}`;
}

// POST /api/admin/assist — streams AI writing help for the admin MDX editor (plain text stream)
export async function POST(req: Request): Promise<Response> {
    if (!isSameOrigin(req)) {
        return new Response("Forbidden", { status: 403 });
    }

    const { user, isAdmin } = await getAuthSession();

    if (!user || !isAdmin) {
        return new Response("Unauthorized", { status: 401 });
    }

    if (limiter.isLimited(user.id)) {
        return new Response("Too many requests — please wait a moment.", { status: 429, headers: { "Retry-After": "60" } });
    }

    let body: unknown;

    try {
        body = await req.json();
    } catch {
        return new Response("Invalid request body.", { status: 400 });
    }

    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
        return new Response(parsed.error.issues[0]?.message ?? "Invalid request.", { status: 400 });
    }

    const { mode, source, selection, instruction } = parsed.data;

    const prompt = [
        `TASK: ${AI_WRITING_MODES[mode]}`,
        instruction ? `AUTHOR INSTRUCTION: ${instruction}` : "",
        selection.trim() ? `SELECTION:\n<selection>\n${selection}\n</selection>` : "SELECTION: (none)",
        `ARTICLE SOURCE:\n<article>\n${clipSource(source)}\n</article>`,
    ]
        .filter((part) => part.length > 0)
        .join("\n\n");

    try {
        const result = streamText({
            model: anthropic(AI_WRITING_CONFIG.model),
            system: AI_WRITING_CONFIG.systemPrompt,
            maxOutputTokens: AI_WRITING_CONFIG.maxTokens,
            messages: [{ role: "user", content: prompt }],
            abortSignal: req.signal,
            onError: ({ error }) => {
                console.error("[assist] generation failed:", error);
            },
        });

        return result.toTextStreamResponse({ headers: { "Cache-Control": "no-store" } });
    } catch (error: unknown) {
        console.error("[assist] unhandled error:", error);
        return new Response("Could not generate a response.", { status: 500 });
    }
}
