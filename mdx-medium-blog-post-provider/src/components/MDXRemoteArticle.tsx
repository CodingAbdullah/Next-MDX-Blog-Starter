import { MDXRemote } from 'next-mdx-remote/rsc';
import rehypeSlug from 'rehype-slug';
import { useMDXComponents } from '../../mdx-components';
import matter from 'gray-matter';

// Pass in the MDX remote article content as a string
// Utilize the gray matter library to separate article content from article metadata (front-matter)
// rehype-slug adds heading ids that match the table of contents (extractHeadings)
export default function MDXRemoteArticle({ content }: { content: string }): React.JSX.Element {
    const { content: mdxContent } = matter(content);

    // MDX Remote used to capture article data from database
    return (
        <div>
            <MDXRemote
                source={mdxContent}
                components={useMDXComponents({})}
                options={{ mdxOptions: { rehypePlugins: [rehypeSlug] } }}
            />
        </div>
    );
}
