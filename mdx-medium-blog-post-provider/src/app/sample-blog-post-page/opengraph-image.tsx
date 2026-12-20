import renderArticleOgImage, { OG_IMAGE_SIZE } from "@/utils/functions/seo/renderArticleOgImage";
import { ArticleAuthorInfoList, ArticleHeaderInfoList } from "@/utils/constants";

export const alt = ArticleHeaderInfoList.articleTitle;
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

// Open Graph image for the static sample article, generated once at build time
export default async function Image(): Promise<Response> {
    return renderArticleOgImage({
        title: ArticleHeaderInfoList.articleTitle,
        description: ArticleHeaderInfoList.articleDescription,
        authorName: ArticleAuthorInfoList.authorName,
        tags: ArticleHeaderInfoList.articleTags,
        coverImageURL: ArticleHeaderInfoList.articleCoverImageURL.coverImageURL,
    });
}
