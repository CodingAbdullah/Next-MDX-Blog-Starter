// Average adult reading speed for technical prose
export const WORDS_PER_MINUTE = 200;

// Code is skimmed more slowly than prose but rarely read word by word; count it at half weight
const CODE_WORD_WEIGHT = 0.5;

function countWords(text: string): number {
    return text.split(/\s+/).filter((word: string): boolean => /[\p{L}\p{N}]/u.test(word)).length;
}

// Estimate reading time from raw MDX: frontmatter, imports/exports, JSX/HTML tags,
// link URLs and markdown punctuation are ignored so only readable words are counted.
export function countReadableWords(mdx: string): number {
    const withoutFrontmatter = mdx.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");

    let codeWords = 0;
    const withoutCode = withoutFrontmatter.replace(/(```|~~~)[^\n]*\n([\s\S]*?)\1/g, (_match: string, _fence: string, code: string): string => {
        codeWords += countWords(code);
        return " ";
    });

    const prose = withoutCode
        .replace(/^\s*(import|export)\s.*$/gm, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/`([^`]*)`/g, "$1")
        .replace(/[#>*_~|=-]+/g, " ");

    return Math.round(countWords(prose) + codeWords * CODE_WORD_WEIGHT);
}

// "N min read" for an MDX document (minimum one minute)
export default function calculateReadingTime(mdx: string): string {
    const minutes = Math.max(1, Math.ceil(countReadableWords(mdx) / WORDS_PER_MINUTE));
    return `${minutes} min read`;
}
