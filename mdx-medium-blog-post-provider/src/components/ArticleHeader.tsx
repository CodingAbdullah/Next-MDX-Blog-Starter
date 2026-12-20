import { Avatar } from "@radix-ui/react-avatar";
import { Badge } from "./ui/badge";
import ArticleCoverImage from "./ArticleCoverImage";
import CopyLinkButton from "./CopyLinkButton";
import SocialShareButtons from "./SocialShareButtons";
import type { ArticleHeaderInfoType } from "@/utils/types";
import Image from "next/image";
import Link from "next/link";
import { Eye } from "lucide-react";
import PrintButton from "./PrintButton";

interface ArticleHeaderProps {
    articleHeaderInformation: ArticleHeaderInfoType;
    viewCount?: number;
    viewCounterSlot?: React.ReactNode;
    // Extra header actions (e.g. the bookmark button)
    actionsSlot?: React.ReactNode;
    // Links the author name to their profile page when provided
    authorProfileHref?: string;
}

// Article Header custom component
export default function ArticleHeader({ articleHeaderInformation, viewCount, viewCounterSlot, actionsSlot, authorProfileHref }: ArticleHeaderProps): React.JSX.Element {
    const authorName = articleHeaderInformation.articleAuthorInfo.authorName;

    return (
        <div className="mb-8">
            <Badge className="mb-3 bg-green-50 text-green-800 border border-green-300/60 dark:bg-green-900/60 dark:text-green-100 dark:border-green-500/50">
                { articleHeaderInformation.articleTags[0] }
            </Badge>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6 matrix-glow leading-tight text-green-700 dark:text-green-300">
                { articleHeaderInformation.articleTitle }
            </h1>
            <p className="text-base sm:text-xl text-green-800/70 dark:text-green-200/80 mb-4 sm:mb-6 leading-relaxed">
                { articleHeaderInformation.articleDescription }
            </p>
            {/* Author info and publish date */}
            <div className="flex flex-col sm:flex-row sm:items-center mb-4 sm:mb-6 space-y-2 sm:space-y-0">
                <div className="flex items-center">
                    <Avatar className="h-10 w-10 sm:h-12 sm:w-12 mr-3 sm:mr-4 border-2 border-green-500/30">
                        <Image src={ articleHeaderInformation.articleAuthorInfo.authorProfileImageURL } alt={ authorName } width={48} height={48} className="rounded-full object-cover" />
                    </Avatar>
                    <div>
                        <p className="font-medium text-green-700 dark:text-green-300 text-sm sm:text-base">
                            { authorProfileHref ? (
                                <Link href={ authorProfileHref } className="hover:underline">{ authorName }</Link>
                            ) : authorName }
                        </p>
                        <p className="text-xs sm:text-sm text-green-600/70 dark:text-green-400/70">
                        Published on { articleHeaderInformation.articlePublishDate } • { articleHeaderInformation.articleReadingTime }
                        { viewCount !== undefined && (
                            <span className="inline-flex items-center gap-1 ml-2">
                                • <Eye className="inline h-3 w-3" /> { viewCount.toLocaleString() } views
                            </span>
                        )}
                        { viewCounterSlot }
                        </p>
                    </div>
                </div>
            </div>
            {/* Copy link and social share actions */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 mb-4 sm:mb-6 print:hidden">
                <CopyLinkButton />
                { actionsSlot }
                <PrintButton />
                <SocialShareButtons articleTitle={ articleHeaderInformation.articleTitle } />
            </div>
            {/* Cover image */}
            <ArticleCoverImage coverImageURL={ articleHeaderInformation.articleCoverImageURL.coverImageURL } />
        </div>
    )
}
