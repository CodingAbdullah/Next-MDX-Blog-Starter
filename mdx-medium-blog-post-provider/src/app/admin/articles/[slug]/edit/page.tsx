import { notFound } from "next/navigation";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { requireAdmin } from "@/utils/functions/auth";
import type { ArticleRecordType } from "@/utils/types";

export default async function EditArticlePage({ params }: { params: Promise<{ slug: string }> }): Promise<React.JSX.Element> {
    const slug = (await params).slug;
    const { supabase } = await requireAdmin(`/admin/articles/${encodeURIComponent(slug)}/edit`);

    const { data, error } = await supabase.from("Article").select("*").eq("slug", slug).maybeSingle();

    if (error) {
        throw new Error(`Could not load the article: ${error.message}`);
    }

    if (!data) {
        notFound();
    }

    const article = data as ArticleRecordType;

    return (
        <div>
            <h1 className="mb-4 text-2xl font-bold matrix-glow text-green-700 dark:text-green-300">Edit: {article.title}</h1>
            <ArticleEditor
                // Remount on navigation between articles so editor state never leaks across them
                key={article.slug}
                originalSlug={article.slug}
                initialSource={article.content}
                initialPublished={article.published !== false}
                initialPublishAt={article.publish_at ?? null}
            />
        </div>
    );
}
