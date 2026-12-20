'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';
import { MessageSquare } from 'lucide-react';

const GISCUS_ORIGIN = 'https://giscus.app';

// Public Giscus configuration (from https://giscus.app). All four must be set to enable comments.
const GISCUS_CONFIG = {
    repo: process.env.NEXT_PUBLIC_GISCUS_REPO ?? '',
    repoId: process.env.NEXT_PUBLIC_GISCUS_REPO_ID ?? '',
    category: process.env.NEXT_PUBLIC_GISCUS_CATEGORY ?? '',
    categoryId: process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID ?? '',
};

const isConfigured = Object.values(GISCUS_CONFIG).every((value) => value.trim().length > 0);

function giscusTheme(resolvedTheme: string | undefined): string {
    return resolvedTheme === 'light' ? 'light' : 'dark';
}

// GitHub Discussions-backed comments. The giscus script is injected lazily once the
// section scrolls near the viewport, so it never competes with the article for bandwidth.
// Each article maps to its own discussion via the `term` (the slug).
export default function GiscusComments({ term }: { term: string }): React.JSX.Element | null {
    const containerRef = useRef<HTMLDivElement>(null);
    const { resolvedTheme } = useTheme();
    // Theme at injection time; read inside the effect without re-injecting on every theme change
    const themeRef = useRef<string | undefined>(resolvedTheme);

    // Inject the client script when the container approaches the viewport
    useEffect(() => {
        const container = containerRef.current;
        if (!isConfigured || !container) return;

        const inject = (): void => {
            container.replaceChildren();
            const script = document.createElement('script');
            script.src = `${GISCUS_ORIGIN}/client.js`;
            script.async = true;
            script.crossOrigin = 'anonymous';
            const attributes: Record<string, string> = {
                'data-repo': GISCUS_CONFIG.repo,
                'data-repo-id': GISCUS_CONFIG.repoId,
                'data-category': GISCUS_CONFIG.category,
                'data-category-id': GISCUS_CONFIG.categoryId,
                'data-mapping': 'specific',
                'data-term': term,
                'data-strict': '1',
                'data-reactions-enabled': '1',
                'data-emit-metadata': '0',
                'data-input-position': 'top',
                'data-theme': giscusTheme(themeRef.current),
                'data-lang': 'en',
                'data-loading': 'lazy',
            };
            for (const [name, value] of Object.entries(attributes)) {
                script.setAttribute(name, value);
            }
            container.appendChild(script);
        };

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    observer.disconnect();
                    inject();
                }
            },
            { rootMargin: '400px 0px' }
        );

        observer.observe(container);

        return () => {
            observer.disconnect();
            container.replaceChildren();
        };
    }, [term]);

    // Keep the embedded iframe's theme in sync with the site theme
    useEffect(() => {
        themeRef.current = resolvedTheme;
        const iframe = containerRef.current?.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
        iframe?.contentWindow?.postMessage({ giscus: { setConfig: { theme: giscusTheme(resolvedTheme) } } }, GISCUS_ORIGIN);
    }, [resolvedTheme]);

    if (!isConfigured) {
        return null;
    }

    return (
        <section aria-labelledby="comments-heading" className="glass-card p-4 sm:p-6 mb-8 sm:mb-12 print:hidden">
            <h2 id="comments-heading" className="flex items-center gap-2 text-lg sm:text-xl font-semibold mb-4 matrix-glow text-green-700 dark:text-green-300">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
                Comments
            </h2>
            <div ref={containerRef} className="giscus min-h-24" />
        </section>
    );
}
