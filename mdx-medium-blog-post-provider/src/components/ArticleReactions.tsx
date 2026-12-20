'use client';

import { useEffect, useState } from 'react';
import { Heart, Lightbulb, PartyPopper, ThumbsUp, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { createLocalStore, useLocalStore } from '@/lib/localStore';
import { REACTION_LABELS, REACTION_STORAGE_KEY, REACTION_TYPES, isReactionType, type ReactionType } from '@/utils/constants/ReactionConstants';
import type { ReactionCounts } from '@/utils/functions/rpc/reactions';

const REACTION_ICONS: Record<ReactionType, LucideIcon> = {
    like: ThumbsUp,
    love: Heart,
    insightful: Lightbulb,
    celebrate: PartyPopper,
};

type GivenReactions = Record<string, ReactionType[]>;

const givenReactionsStore = createLocalStore<GivenReactions>(
    REACTION_STORAGE_KEY,
    (raw: unknown): GivenReactions => {
        if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
        const result: GivenReactions = {};
        for (const [slug, value] of Object.entries(raw as Record<string, unknown>)) {
            if (Array.isArray(value)) result[slug] = value.filter(isReactionType);
        }
        return result;
    },
    {}
);

const EMPTY_GIVEN: ReactionType[] = [];

function zeroCounts(): ReactionCounts {
    return Object.fromEntries(REACTION_TYPES.map((type) => [type, 0])) as ReactionCounts;
}

// Reactions bar with optimistic UI: the count and pressed state change instantly,
// then roll back with a toast if the server rejects the update.
export default function ArticleReactions({ slug }: { slug: string }): React.JSX.Element {
    const [counts, setCounts] = useState<ReactionCounts | null>(null);
    const [pending, setPending] = useState<ReactionType | null>(null);
    const [given, updateGiven] = useLocalStore(givenReactionsStore);
    const givenForSlug = given[slug] ?? EMPTY_GIVEN;

    useEffect(() => {
        const controller = new AbortController();

        fetch(`/api/reactions/${encodeURIComponent(slug)}`, { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
            .then((data: { ok: boolean; counts?: ReactionCounts }) => {
                setCounts(data.ok && data.counts ? data.counts : zeroCounts());
            })
            .catch((error: unknown) => {
                if ((error as Error).name !== 'AbortError') setCounts(zeroCounts());
            });

        return () => controller.abort();
    }, [slug]);

    const toggle = async (reaction: ReactionType): Promise<void> => {
        if (!counts || pending) return;

        const isAdding = !givenForSlug.includes(reaction);
        const previousCounts = counts;
        const delta = isAdding ? 1 : -1;

        // Optimistic update
        setPending(reaction);
        setCounts({ ...counts, [reaction]: Math.max(0, counts[reaction] + delta) });
        updateGiven((current) => ({
            ...current,
            [slug]: isAdding ? [...(current[slug] ?? []), reaction] : (current[slug] ?? []).filter((r) => r !== reaction),
        }));

        try {
            const res = await fetch(`/api/reactions/${encodeURIComponent(slug)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reaction, action: isAdding ? 'add' : 'remove' }),
            });
            const data = (await res.json()) as { ok: boolean; count?: number; message?: string };

            if (!res.ok || !data.ok || typeof data.count !== 'number') {
                throw new Error(data.message ?? 'Could not save your reaction.');
            }

            // Reconcile with the authoritative count
            const serverCount = data.count;
            setCounts((current) => (current ? { ...current, [reaction]: serverCount } : current));
        } catch (error: unknown) {
            setCounts(previousCounts);
            updateGiven((current) => ({
                ...current,
                [slug]: isAdding ? (current[slug] ?? []).filter((r) => r !== reaction) : [...(current[slug] ?? []), reaction],
            }));
            toast.error(error instanceof Error ? error.message : 'Could not save your reaction.');
        } finally {
            setPending(null);
        }
    };

    return (
        <section aria-label="Reactions" className="mb-8 print:hidden">
            <h2 className="sr-only">React to this article</h2>
            <div className="flex flex-wrap items-center gap-2">
                {REACTION_TYPES.map((reaction) => {
                    const Icon = REACTION_ICONS[reaction];
                    const isActive = givenForSlug.includes(reaction);
                    const count = counts?.[reaction];

                    return (
                        <button
                            key={reaction}
                            type="button"
                            onClick={() => void toggle(reaction)}
                            disabled={counts === null || pending !== null}
                            aria-pressed={isActive}
                            aria-label={`${REACTION_LABELS[reaction]}${count !== undefined ? ` (${count})` : ''}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-green-500/40 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 transition-colors hover:bg-green-100 disabled:cursor-wait disabled:opacity-70 aria-pressed:border-green-600 aria-pressed:bg-green-600 aria-pressed:text-white dark:bg-green-900/20 dark:text-green-300 dark:hover:bg-green-800/40 dark:aria-pressed:bg-green-500 dark:aria-pressed:text-black"
                        >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            <span>{REACTION_LABELS[reaction]}</span>
                            <span className="tabular-nums" aria-hidden="true">{count ?? '–'}</span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
