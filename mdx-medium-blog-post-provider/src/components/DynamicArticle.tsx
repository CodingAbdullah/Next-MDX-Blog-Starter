// Custom Article Canvas Page for creating and publishing a Medium style blog post
import ArticleAuthorBio from "@/components/ArticleAuthorBio";
import ArticleHeader from "@/components/ArticleHeader";
import ArticleSummarizer from "@/components/ArticleSummarizer";
import MDXRemoteArticle from "./MDXRemoteArticle";
import ReadingProgressBar from "@/components/ReadingProgressBar";
import BackToTopButton from "@/components/BackToTopButton";
import NewsletterSignup from "@/components/NewsletterSignup";
import RelatedArticles from "@/components/RelatedArticles";
import ArticleJsonLd from "@/components/ArticleJsonLd";
import { incrementViewCount } from "@/utils/functions";
import type { ArticleAuthorInfoType, ArticleHeaderInfoType, ArticleRecordType } from "@/utils/types";

// Format the stored publish date for display; DATE columns are calendar dates, so render in UTC to avoid off-by-one days
function formatPublishDate(value: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

// Custom Dynamic Article component renders an article stored in a Supabase database
// The page resolves the article (and 404s when missing) before rendering this component
export default async function DynamicArticle({ article } : { article: ArticleRecordType }): Promise<React.JSX.Element> {
  const viewCount = await incrementViewCount(article.slug);
  const tags = article.tags ?? [];

  const authorInformation: ArticleAuthorInfoType = {
    authorName: article.articleAuthorName,
    authorDescription: article.articleAuthorDescription,
    authorProfileImageURL: article.articleAuthorProfileImageURL,
  };

  const headerInformation: ArticleHeaderInfoType = {
    articleTags: tags,
    articleTitle: article.title,
    articleDescription: article.description,
    articleAuthorInfo: authorInformation,
    articleCoverImageURL: { coverImageURL: article.cover_image_url },
    articlePublishDate: formatPublishDate(article.date),
    articleReadingTime: article.reading_time,
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <ArticleJsonLd
        path={`/dynamic/${encodeURIComponent(article.slug)}`}
        title={article.title}
        description={article.description}
        coverImageURL={article.cover_image_url}
        publishedAt={article.date}
        modifiedAt={article.updated_at}
        authorName={article.articleAuthorName}
        authorDescription={article.articleAuthorDescription}
        authorProfileImageURL={article.articleAuthorProfileImageURL}
        tags={tags}
      />
      <ReadingProgressBar />
      <BackToTopButton />
      <main className="flex-grow px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <ArticleHeader articleHeaderInformation={headerInformation} viewCount={viewCount} />
          <ArticleSummarizer slug={article.slug} />
          <div className="glass-card p-8 mb-8">
            <MDXRemoteArticle content={article.content} />
          </div>
          <ArticleAuthorBio authorInformation={authorInformation} />
          <RelatedArticles slug={article.slug} tags={tags} />
          <NewsletterSignup />
        </div>
      </main>
    </div>
  );
};
