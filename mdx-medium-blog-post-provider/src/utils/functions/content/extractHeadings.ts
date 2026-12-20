import GithubSlugger from "github-slugger";

export interface TocHeading {
    id: string;
    text: string;
    depth: 2 | 3;
}

// Reduce inline markdown to the plain text a rendered heading would contain
export function headingPlainText(markdown: string): string {
    return markdown
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/<[^>]+>/g, "")
        .replace(/`([^`]*)`/g, "$1")
        .replace(/(\*\*|__)(.*?)\1/g, "$2")
        .replace(/(\*|_)(.*?)\1/g, "$2")
        .replace(/~~(.*?)~~/g, "$1")
        .replace(/\s+#+\s*$/, "")
        .trim();
}

// Collect the h2/h3 headings of an MDX document for the table of contents.
// Ids are generated with github-slugger — the same algorithm (including duplicate
// suffixes like "setup-1") that rehype-slug applies to the rendered headings.
export default function extractHeadings(mdx: string): TocHeading[] {
    const slugger = new GithubSlugger();
    const headings: TocHeading[] = [];
    const body = mdx.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");

    let openFence: string | null = null;

    for (const line of body.split(/\r?\n/)) {
        const fenceMatch = /^\s*(```|~~~)/.exec(line);

        if (fenceMatch) {
            const fence = fenceMatch[1];
            openFence = openFence === null ? fence : openFence === fence ? null : openFence;
            continue;
        }

        if (openFence !== null) {
            continue;
        }

        // MDX disables indented code blocks, so indented "#" lines still render as headings
        const headingMatch = /^\s*(#{1,6})\s+(.+)$/.exec(line);

        if (!headingMatch) {
            continue;
        }

        const text = headingPlainText(headingMatch[2]);

        if (text.length === 0) {
            continue;
        }

        // Every heading advances the slugger so duplicate suffixes stay in sync with rehype-slug
        const id = slugger.slug(text);
        const depth = headingMatch[1].length;

        if (depth === 2 || depth === 3) {
            headings.push({ id, text, depth });
        }
    }

    return headings;
}
