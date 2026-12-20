// Maximum slug length; matches articleSlugSchema
export const MAX_SLUG_LENGTH = 200;

// Derive a URL-safe article slug from its title.
// "React 19: What's New?" -> "react-19-whats-new"
// Accents are folded to ASCII ("Café" -> "cafe"); the result always satisfies articleSlugSchema
// unless the title contains no letters or digits at all, in which case "" is returned.
export default function slugifyTitle(title: string): string {
    return title
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, MAX_SLUG_LENGTH)
        .replace(/-+$/g, "");
}
