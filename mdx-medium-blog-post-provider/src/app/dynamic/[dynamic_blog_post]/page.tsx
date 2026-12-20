// Custom Article Canvas Page for creating and publishing a Medium style blog post
import DynamicArticle from "@/components/DynamicArticle";
import { SITE_NAME, SITE_URL } from "@/utils/constants";
import type { Metadata } from 'next';
import { notFound } from "next/navigation";
import applyLocalArticleOverride from "@/utils/functions/dev/localArticleOverride";
import { getArticleLookup } from "./getArticle";

interface DynamicBlogPostPageProps {
  params: Promise<{ dynamic_blog_post: string }>;
}

// Convert a stored date to ISO 8601 for Open Graph; undefined when it cannot be parsed
function toIsoDate(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

// Generate metadata from the article itself so titles, descriptions and previews match the page and its JSON-LD.
// The social image comes from the sibling opengraph-image.tsx (title + cover, generated per post).
export async function generateMetadata({ params }: DynamicBlogPostPageProps): Promise<Metadata> {
  const articleSlug = (await params).dynamic_blog_post;
  const { article, isPreview } = await getArticleLookup(articleSlug);

  // The page calls notFound() for missing articles; app/not-found.tsx supplies the 404 title and noindex
  if (!article) {
    return {};
  }

  const title = `${article.title} | ${SITE_NAME}`;
  const url = `${SITE_URL}/dynamic/${encodeURIComponent(article.slug)}`;
  const tags = (article.tags ?? []).filter((tag) => tag.trim().length > 0);

  return {
    title,
    description: article.description,
    keywords: tags,
    authors: [{ name: article.articleAuthorName }],
    alternates: { canonical: url },
    // Never let a preview of an unpublished article be indexed
    robots: isPreview ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description: article.description,
      type: 'article',
      url,
      siteName: SITE_NAME,
      publishedTime: toIsoDate(article.date),
      modifiedTime: toIsoDate(article.updated_at),
      authors: [article.articleAuthorName],
      tags,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: article.description,
    },
  };
}

// Force server-side rendering — this page fetches from Supabase and increments the view count at request time
export const dynamic = 'force-dynamic';

// Dynamic article page: loads the article (shared, cached lookup with generateMetadata) and 404s when it does not exist
export default async function DynamicBlogPostPage({ params }: DynamicBlogPostPageProps): Promise<React.JSX.Element> {
  const articleSlug = (await params).dynamic_blog_post;
  const { article: storedArticle, isPreview } = await getArticleLookup(articleSlug);

  if (!storedArticle) {
    notFound();
  }

  // Development: render the local src/markdown/<slug>.mdx when present (hot reload)
  const article = await applyLocalArticleOverride(storedArticle);

  if (article.content.trim().length === 0) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <main id="main-content" className="flex-grow px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <DynamicArticle article={article} isPreview={isPreview} />
        </div>
      </main>
    </div>
  );
};
