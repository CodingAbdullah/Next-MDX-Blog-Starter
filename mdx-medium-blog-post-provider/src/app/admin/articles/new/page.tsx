import ArticleEditor from "@/components/admin/ArticleEditor";
import { ArticleAuthorInfoList } from "@/utils/constants";
import { requireAdmin } from "@/utils/functions/auth";

function newArticleTemplate(): string {
    const today = new Date().toISOString().slice(0, 10);

    return `---
title: "Untitled article"
description: "A one-sentence summary of the article."
publishedAt: "${today}"
author: "${ArticleAuthorInfoList.authorName}"
tags: ["Next.js"]
image: "https://mdx-blog-bucket.s3.us-east-2.amazonaws.com/article-image-cover.PNG"
---

## Introduction

Start writing here. The preview on the right updates as you type.
`;
}

export default async function NewArticlePage(): Promise<React.JSX.Element> {
    await requireAdmin("/admin/articles/new");

    return (
        <div>
            <h1 className="mb-4 text-2xl font-bold matrix-glow text-green-700 dark:text-green-300">New article</h1>
            <ArticleEditor originalSlug={null} initialSource={newArticleTemplate()} initialPublished={false} initialPublishAt={null} />
        </div>
    );
}
