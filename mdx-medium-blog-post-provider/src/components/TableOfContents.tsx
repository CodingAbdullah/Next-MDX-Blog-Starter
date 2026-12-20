'use client';

import { useEffect, useMemo, useState } from 'react';
import { ListTree } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TocHeading } from '@/utils/functions/content/extractHeadings';

// Track which heading is currently being read (the last one scrolled past the top band)
function useActiveHeading(ids: string[]): string | null {
    const [activeId, setActiveId] = useState<string | null>(null);

    useEffect(() => {
        const elements = ids
            .map((id) => document.getElementById(id))
            .filter((element): element is HTMLElement => element !== null);

        if (elements.length === 0) return;

        const visible = new Set<string>();

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) visible.add(entry.target.id);
                    else visible.delete(entry.target.id);
                }

                const firstVisible = elements.find((element) => visible.has(element.id));
                if (firstVisible) setActiveId(firstVisible.id);
            },
            { rootMargin: '0px 0px -70% 0px', threshold: 0 }
        );

        for (const element of elements) observer.observe(element);

        return () => observer.disconnect();
    }, [ids]);

    return activeId;
}

function TocLinks({ headings, activeId }: { headings: TocHeading[]; activeId: string | null }): React.JSX.Element {
    return (
        <ol className="space-y-1.5 text-sm">
            {headings.map((heading) => (
                <li key={heading.id} className={heading.depth === 3 ? 'pl-4' : undefined}>
                    <a
                        href={`#${heading.id}`}
                        aria-current={activeId === heading.id ? 'location' : undefined}
                        className={cn(
                            'block leading-snug text-green-800/70 hover:text-green-700 dark:text-green-200/70 dark:hover:text-green-300 transition-colors',
                            activeId === heading.id && 'font-semibold text-green-700 dark:text-green-300'
                        )}
                    >
                        {heading.text}
                    </a>
                </li>
            ))}
        </ol>
    );
}

// Auto-generated table of contents. Headings come from the server (extractHeadings);
// ids match the rendered headings (rehype-slug / heading components).
// Sticky sidebar on very wide screens; a collapsible panel above the article otherwise.
export default function TableOfContents({ headings }: { headings: TocHeading[] }): React.JSX.Element | null {
    const ids = useMemo<string[]>(() => headings.map((heading) => heading.id), [headings]);
    const activeId = useActiveHeading(ids);

    if (headings.length < 2) {
        return null;
    }

    return (
        <>
            <details className="glass-card mb-8 p-4 2xl:hidden print:hidden">
                <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-green-700 dark:text-green-300">
                    <ListTree className="h-4 w-4" aria-hidden="true" />
                    Table of contents
                </summary>
                <nav aria-label="Table of contents" className="mt-3">
                    <TocLinks headings={headings} activeId={activeId} />
                </nav>
            </details>

            <aside className="hidden 2xl:block fixed top-24 left-[calc(50%+29rem)] w-60 max-h-[calc(100vh-8rem)] overflow-y-auto matrix-scrollbar print:hidden">
                <nav aria-label="Table of contents (sidebar)">
                    <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-green-700 dark:text-green-400">
                        <ListTree className="h-4 w-4" aria-hidden="true" />
                        On this page
                    </p>
                    <TocLinks headings={headings} activeId={activeId} />
                </nav>
            </aside>
        </>
    );
}
