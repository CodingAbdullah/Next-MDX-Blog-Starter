import type { MetadataRoute } from 'next';
import { fetchAllArticles, fetchAllAuthors, fetchAllTags } from '@/utils/functions';
import { FEATURED_AUTHOR_NAME, SITE_URL } from '@/utils/constants';

const BASE_URL = SITE_URL;

// Regenerated hourly (and on demand through /api/revalidate) so new and scheduled posts are picked up
export const revalidate = 3600;

// Static routes map
const STATIC_ROUTES: MetadataRoute.Sitemap = [
  {
    url: BASE_URL,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 1.0,
  },
  {
    url: `${BASE_URL}/sample-blog-post-page`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    url: `${BASE_URL}/code-sandbox`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  },
  {
    url: `${BASE_URL}/chat`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  },
  {
    url: `${BASE_URL}/articles`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.8,
  },
  {
    url: `${BASE_URL}/tags`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.6,
  },
  {
    url: `${BASE_URL}/authors`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.6,
  },
  {
    url: `${BASE_URL}/search`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.4,
  },
];

// Tag archive and author profile pages; an unavailable source just contributes nothing
async function fetchTaxonomyRoutes(): Promise<MetadataRoute.Sitemap> {
  const [tags, authors] = await Promise.all([
    fetchAllTags().catch(() => []),
    fetchAllAuthors().catch(() => []),
  ]);

  return [
    ...tags.map((tag) => ({
      url: `${BASE_URL}/tags/${encodeURIComponent(tag.slug)}`,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
    ...authors.map((author) => ({
      url: `${BASE_URL}/authors/${encodeURIComponent(author.slug)}`,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
  ];
}

// Use the article's own timestamp so crawlers only re-fetch changed posts; fall back to now when missing
function toLastModified(value: unknown): Date {
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date();
}

// Dynamic routes map
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let dynamicRoutes: MetadataRoute.Sitemap = [];

  try {
    const articles = await fetchAllArticles();

    if (articles) {
      dynamicRoutes = articles
        .filter((article): article is typeof article & { slug: string } =>
          typeof article.slug === 'string' && article.slug.length > 0
        )
        // Same demo scope as every other public listing
        .filter((article) => !FEATURED_AUTHOR_NAME || article.articleAuthorName === FEATURED_AUTHOR_NAME)
        .map((article) => ({
          url: `${BASE_URL}/dynamic/${encodeURIComponent(article.slug)}`,
          lastModified: toLastModified(article.updated_at ?? article.date),
          changeFrequency: 'weekly' as const,
          priority: 0.9,
        }));
    }
  } catch {
    // Supabase unavailable at build time — static routes still served
  }

  return [...STATIC_ROUTES, ...dynamicRoutes, ...(await fetchTaxonomyRoutes())];
}
