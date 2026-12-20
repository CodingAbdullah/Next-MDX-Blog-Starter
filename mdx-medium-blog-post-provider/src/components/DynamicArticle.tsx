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
import ArticleSeriesNav from "@/components/ArticleSeriesNav";
import ArticleReactions from "@/components/ArticleReactions";
import BookmarkButton from "@/components/BookmarkButton";
import GiscusComments from "@/components/GiscusComments";
import TableOfContents from "@/components/TableOfContents";
import PreviewBanner from "@/components/PreviewBanner";
import MdxHotReload from "@/components/MdxHotReload";
import { calculateReadingTime, extractHeadings, incrementViewCount, slugifyAuthorName } from "@/utils/functions";
import type { ArticleAuthorInfoType, ArticleHeaderInfoType, ArticleRecordType } from "@/utils/types";

// Format the stored publish date for display; DATE columns are calendar dates, so render in UTC to avoid off-by-one days
function formatPublishDate(value: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

interface DynamicArticleProps {
  article: ArticleRecordType;
  // Opened by an admin through Draft Mode: show the preview banner and skip view counting
  isPreview?: boolean;
}

// Custom Dynamic Article component renders an article stored in a Supabase database
// The page resolves the article (and 404s when missing) before rendering this component
export default async function DynamicArticle({ article, isPreview = false }: DynamicArticleProps): Promise<React.JSX.Element> {
  const viewCount = isPreview ? undefined : await incrementViewCount(article.slug);
  const tags = article.tags ?? [];
  const articlePath = `/dynamic/${encodeURIComponent(article.slug)}`;
  const headings = extractHeadings(article.content);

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
    // Always derived from the current MDX so it can never drift from the content
    articleReadingTime: calculateReadingTime(article.content),
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {isPreview && <PreviewBanner article={article} />}
      {process.env.NODE_ENV === "development" && <MdxHotReload slug={article.slug} />}
      <ArticleJsonLd
        path={articlePath}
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
          <ArticleHeader
            articleHeaderInformation={headerInformation}
            viewCount={viewCount}
            authorProfileHref={`/authors/${slugifyAuthorName(article.articleAuthorName)}`}
            actionsSlot={<BookmarkButton slug={article.slug} title={article.title} path={articlePath} />}
          />
          {article.series_id && <ArticleSeriesNav seriesId={article.series_id} currentSlug={article.slug} />}
          <div className="print:hidden">
            <ArticleSummarizer slug={article.slug} />
          </div>
          <TableOfContents headings={headings} />
          <article className="glass-card p-8 mb-8 article-body">
            <MDXRemoteArticle content={article.content} />
          </article>
          <ArticleReactions slug={article.slug} />
          <ArticleAuthorBio authorInformation={authorInformation} />
          <div className="print:hidden">
            <RelatedArticles slug={article.slug} tags={tags} />
          </div>
          <GiscusComments term={article.slug} />
          <div className="print:hidden">
            <NewsletterSignup />
          </div>
        </div>
      </main>
    </div>
  );
};
