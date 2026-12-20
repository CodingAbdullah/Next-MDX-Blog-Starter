'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Development helper: re-renders the current dynamic article whenever its local
// src/markdown/<slug>.mdx file is saved. Rendered only when NODE_ENV === "development".
export default function MdxHotReload({ slug }: { slug: string }): null {
    const router = useRouter();

    useEffect(() => {
        const source = new EventSource(`/api/dev/mdx-watch?slug=${encodeURIComponent(slug)}`);
        const onChange = (): void => router.refresh();

        source.addEventListener('change', onChange);

        return () => {
            source.removeEventListener('change', onChange);
            source.close();
        };
    }, [slug, router]);

    return null;
}
