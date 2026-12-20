import { fetchArticle } from "@/utils/functions";
import renderArticleOgImage, { OG_IMAGE_SIZE } from "@/utils/functions/seo/renderArticleOgImage";
import { SITE_NAME } from "@/utils/constants";

export const alt = `Article cover — ${SITE_NAME}`;
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

// Per-post Open Graph image (title + cover), generated on demand with next/og.
// Uses the public client, so drafts never leak through their social image.
export default async function Image({ params }: { params: Promise<{ dynamic_blog_post: string }> }): Promise<Response> {
    const slug = (await params).dynamic_blog_post;
    let article = null;

    try {
        article = await fetchArticle(slug);
    } catch {
        // Supabase unavailable — fall through to the generic card
    }

    if (!article) {
        return renderArticleOgImage({ title: SITE_NAME });
    }

    return renderArticleOgImage({
        title: article.title,
        description: article.description,
        authorName: article.articleAuthorName,
        tags: article.tags ?? [],
        coverImageURL: article.cover_image_url,
    });
}
