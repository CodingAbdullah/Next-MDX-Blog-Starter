import getSupabaseClient from "../supabase_client/SupabaseClient";
import slugifyAuthorName from "./slugifyAuthorName";

// A blog author with their published article count
export interface AuthorProfile {
    // authors.id — null when derived from the legacy denormalised Article columns
    id: string | null;
    slug: string;
    name: string;
    description: string;
    profileImageURL: string;
    websiteURL: string | null;
    articleCount: number;
}

// Starter-kit only: scoped to the seed author so the demo renders with sample data.
// Set to null once real articles are inserted so every author appears on /authors.
const FEATURED_AUTHOR_NAME: string | null = "Abdullah Muhammad.";

// PostgREST / Postgres codes meaning "the authors table does not exist yet"
const MISSING_TABLE_CODES = new Set<string>(["PGRST205", "42P01", "PGRST200"]);

interface AuthorRow {
    id: string;
    slug: string;
    name: string;
    bio: string | null;
    profile_image_url: string | null;
    website_url: string | null;
    Article: { count: number }[] | null;
}

// Legacy path: derive authors from the articleAuthor* columns on Article
async function fetchAuthorsFromArticles(): Promise<AuthorProfile[]> {
    let query = getSupabaseClient()
        .from("Article")
        .select("articleAuthorName, articleAuthorDescription, articleAuthorProfileImageURL");

    if (FEATURED_AUTHOR_NAME) {
        query = query.eq("articleAuthorName", FEATURED_AUTHOR_NAME);
    }

    const { data, error } = await query;

    if (error) {
        throw new Error("Could not fetch authors");
    }

    const authorsByName = new Map<string, AuthorProfile>();

    for (const row of data ?? []) {
        const name: string | null = row.articleAuthorName;

        if (!name) {
            continue;
        }

        const existing = authorsByName.get(name);

        if (existing) {
            existing.articleCount += 1;
            continue;
        }

        authorsByName.set(name, {
            id: null,
            slug: slugifyAuthorName(name),
            name,
            description: row.articleAuthorDescription ?? "",
            profileImageURL: row.articleAuthorProfileImageURL ?? "",
            websiteURL: null,
            articleCount: 1,
        });
    }

    return [...authorsByName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// Fetch every author with at least one visible article from the authors table
// (scripts/sql/DDL/createAuthorsTable.sql). Falls back to the legacy derivation when
// that migration has not been run, so /authors keeps working during an upgrade.
export default async function fetchAllAuthors(): Promise<AuthorProfile[]> {
    let query = getSupabaseClient()
        .from("authors")
        .select("id, slug, name, bio, profile_image_url, website_url, Article(count)");

    // Exact name match: "Abdullah Muhammad." and "Abdullah Muhammad" are different authors
    if (FEATURED_AUTHOR_NAME) {
        query = query.eq("name", FEATURED_AUTHOR_NAME);
    }

    const { data, error } = await query;

    if (error) {
        if (MISSING_TABLE_CODES.has(error.code)) {
            return fetchAuthorsFromArticles();
        }

        throw new Error("Could not fetch authors");
    }

    // Page slugs come from the name (as article bylines link to them); the stored slug, which
    // carries a hash suffix when two names collide, is the fallback for the second such name
    const usedSlugs = new Set<string>();

    return ((data ?? []) as AuthorRow[])
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((row): AuthorProfile => {
            const nameSlug = slugifyAuthorName(row.name);
            const slug = nameSlug && !usedSlugs.has(nameSlug) ? nameSlug : row.slug;
            usedSlugs.add(slug);
            return {
                id: row.id,
                slug,
                name: row.name,
                description: row.bio ?? "",
                profileImageURL: row.profile_image_url ?? "",
                websiteURL: row.website_url,
                articleCount: row.Article?.[0]?.count ?? 0,
            };
        })
        .filter((author) => author.articleCount > 0)
        .sort((a, b) => a.name.localeCompare(b.name));
}
