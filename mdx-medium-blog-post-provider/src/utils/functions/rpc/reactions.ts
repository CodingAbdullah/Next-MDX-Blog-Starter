import getSupabaseClient from "../supabase_client/SupabaseClient";
import { REACTION_TYPES, isReactionType, type ReactionType } from "../../constants/ReactionConstants";

export type ReactionCounts = Record<ReactionType, number>;

export function emptyReactionCounts(): ReactionCounts {
    return Object.fromEntries(REACTION_TYPES.map((type) => [type, 0])) as ReactionCounts;
}

// Read every reaction count for an article (zeros for reactions nobody has given yet).
// Returns all zeros if the reactions migration has not been run.
export async function fetchReactionCounts(slug: string): Promise<ReactionCounts> {
    const counts = emptyReactionCounts();

    const { data, error } = await getSupabaseClient()
        .from("article_reactions")
        .select("reaction, count")
        .eq("slug", slug.trim());

    if (error) {
        console.error("Could not fetch reactions:", error.message);
        return counts;
    }

    for (const row of (data ?? []) as { reaction: string; count: number }[]) {
        if (isReactionType(row.reaction) && typeof row.count === "number") {
            counts[row.reaction] = row.count;
        }
    }

    return counts;
}

// Add (+1) or remove (-1) a reaction through the react_to_article SECURITY DEFINER RPC.
// Resolves to the reaction's new count.
export async function reactToArticle(slug: string, reaction: ReactionType, delta: 1 | -1): Promise<number> {
    const { data, error } = await getSupabaseClient().rpc("react_to_article", {
        article_slug: slug.trim(),
        reaction_type: reaction,
        delta,
    });

    if (error || typeof data !== "number") {
        throw new Error(`Could not update reaction: ${error?.message ?? "unexpected response"}`);
    }

    return data;
}
