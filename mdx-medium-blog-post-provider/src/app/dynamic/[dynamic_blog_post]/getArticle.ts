import { cache } from "react";
import { fetchArticle } from "@/utils/functions";
import type { ArticleRecordType } from "@/utils/types";

// Request-scoped memoised article lookup, so generateMetadata and the page share one Supabase query.
// Kept beside the route (not in the crud barrel) so the CLI script never pulls in React.
const getArticle: (slug: string) => Promise<ArticleRecordType | null> = cache(fetchArticle);

export default getArticle;
