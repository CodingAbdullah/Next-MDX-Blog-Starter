// Starter-kit demo scope: every public article listing (/articles, /authors, /tags, related
// articles, RSS feed, sitemap) only shows articles whose author name matches this exactly.
// "Abdullah Muhammad." (with the period) and "Abdullah Muhammad" are different authors.
// Set to null once your own articles are inserted so every author's articles appear.
// Full-text search has its own lock in scripts/sql/DDL/createSearchArticlesFunction.sql.
export const FEATURED_AUTHOR_NAME: string | null = "Abdullah Muhammad.";
