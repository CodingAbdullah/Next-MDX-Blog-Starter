// Reaction types — keep in sync with the CHECK constraint in scripts/sql/DDL/createReactionsTable.sql
export const REACTION_TYPES = ["like", "love", "insightful", "celebrate"] as const;

export type ReactionType = (typeof REACTION_TYPES)[number];

export const REACTION_LABELS: Record<ReactionType, string> = {
    like: "Like",
    love: "Love",
    insightful: "Insightful",
    celebrate: "Celebrate",
};

// localStorage key remembering which reactions this browser has given, per slug
export const REACTION_STORAGE_KEY = "article-reactions:v1";

export function isReactionType(value: unknown): value is ReactionType {
    return typeof value === "string" && (REACTION_TYPES as readonly string[]).includes(value);
}
