// Custom Article Canvas Page for creating and publishing a Medium style blog post
import fs from "fs";
import path from "path";
import ArticleAuthorBio from "@/components/ArticleAuthorBio";
import ArticleHeader from "@/components/ArticleHeader";
import { ArticleAuthorInfoList, ArticleHeaderInfoList, SAMPLE_ARTICLE_PUBLISHED_AT } from "@/utils/constants";
import StaticArticle from "@/components/StaticArticle";
import ReadingProgressBar from "@/components/ReadingProgressBar";
import BackToTopButton from "@/components/BackToTopButton";
import ViewCounter from "@/components/ViewCounter";
import NewsletterSignup from "@/components/NewsletterSignup";
import ArticleJsonLd from "@/components/ArticleJsonLd";
import ArticleReactions from "@/components/ArticleReactions";
import BookmarkButton from "@/components/BookmarkButton";
import GiscusComments from "@/components/GiscusComments";
import TableOfContents from "@/components/TableOfContents";
import { calculateReadingTime, extractHeadings } from "@/utils/functions";
import type { ArticleHeaderInfoType } from "@/utils/types";
import type { Metadata } from 'next';

const SAMPLE_SLUG = "sample-blog-post-page";
const SAMPLE_PATH = `/${SAMPLE_SLUG}`;

// Generate metadata for the Sample Blog Post page
export const metadata: Metadata = {
  title: 'Sample Blog Post | Create Next MDX Blog App',
  description: 'A sample blog post demonstrating the MDX Medium Blog Post Provider template capabilities',
  keywords: ['sample content', 'blog post', 'MDX', 'Next.js', 'article'],
  openGraph: {
    title: 'Sample Blog Post | Create Next MDX Blog App',
    description: 'A sample blog post demonstrating the MDX Medium Blog Post Provider template capabilities',
    type: 'article'
  }
};

// Read the article source once at build time (this page is statically generated) to derive
// the reading time and table of contents from the actual MDX instead of hand-maintained values
function readSampleArticleSource(): string {
  try {
    return fs.readFileSync(path.join(process.cwd(), "src", "markdown", "ArticleContent.mdx"), "utf-8");
  } catch {
    return "";
  }
}

// Sample blog post page component containing article content stored locally
// Utilizes the Static Article custom component
const SampleBlogPostPage = (): React.JSX.Element => {
  const source = readSampleArticleSource();
  const headerInformation: ArticleHeaderInfoType = {
    ...ArticleHeaderInfoList,
    articleReadingTime: source ? calculateReadingTime(source) : ArticleHeaderInfoList.articleReadingTime,
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <ArticleJsonLd
        path={SAMPLE_PATH}
        title={ArticleHeaderInfoList.articleTitle}
        description={ArticleHeaderInfoList.articleDescription}
        coverImageURL={ArticleHeaderInfoList.articleCoverImageURL.coverImageURL}
        publishedAt={SAMPLE_ARTICLE_PUBLISHED_AT}
        authorName={ArticleAuthorInfoList.authorName}
        authorDescription={ArticleAuthorInfoList.authorDescription}
        authorProfileImageURL={ArticleAuthorInfoList.authorProfileImageURL}
        tags={ArticleHeaderInfoList.articleTags}
      />
      <ReadingProgressBar />
      <BackToTopButton />
      <main id="main-content" className="flex-grow px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <ArticleHeader
              articleHeaderInformation={headerInformation}
              viewCounterSlot={<ViewCounter slug={SAMPLE_SLUG} />}
              actionsSlot={<BookmarkButton slug={SAMPLE_SLUG} title={ArticleHeaderInfoList.articleTitle} path={SAMPLE_PATH} />}
            />
          <TableOfContents headings={extractHeadings(source)} />
          <StaticArticle />
          <ArticleReactions slug={SAMPLE_SLUG} />
          <ArticleAuthorBio authorInformation={ArticleAuthorInfoList} />
          <GiscusComments term={SAMPLE_SLUG} />
          <div className="print:hidden">
            <NewsletterSignup />
          </div>
        </div>
      </main>
    </div>
  );
};

export default SampleBlogPostPage;
