import type { MDXComponents } from 'mdx/types';
import Image, { ImageProps } from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import CodeBlock from '@/components/customMDXComponents/CodeBlock';
import GitHubGist from '@/components/customMDXComponents/GitHubGist';
import MDXImage from '@/components/customMDXComponents/MDXImage';
import { Children, isValidElement, type ReactNode } from 'react';
import { slug as githubSlug } from 'github-slugger';

// Plain text of a heading's children (for anchor ids on statically compiled MDX)
function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return nodeText(node.props.children);
  }
  if (Array.isArray(node)) {
    return Children.toArray(node).map(nodeText).join('');
  }
  return '';
}

// Dynamic MDX receives ids from rehype-slug; static MDX (compiled by mdx-rs, which runs no
// rehype plugins) falls back to the same github-slugger algorithm so TOC links resolve.
function headingId(id: string | undefined, children: ReactNode): string | undefined {
  if (id) {
    return id;
  }
  const generated = githubSlug(nodeText(children).trim());
  return generated.length > 0 ? generated : undefined;
}
// Custom MDX components for writing Medium article style blog posts
// Optimize Links and Images using Image and Link built-in components replacing img, a tags
// Code blocks, a, b, u, i, img, ul, ol, blockquote, h1, h2, h3, h4, h5, h6, custom component for handling GitHub Gists
// React-Syntax-Highlighting for Code Blocks (GitHub Gists) (integrate into MDX components file)
// Supabase containing Article Metadata (Name, Subtitle, Tags, Date, Slug, Description, etc.)
// *Check to see if Supabase can be used to store article content*
// Map markdown slugs to dynamic file path routing, loading static files
// Supabase for storing article metadata (article content?)
// AWS S3 for article images, thumbnails, etc.
// Gray Matter for MDX content metadata
// Dockerize the application
// Separate branch for SvelteKit version
// npx command script for downloading starting template
// Powershell/Shell script for creating the npx command script
// NPM package publishing as well
/*
// Example of Metadata for a MDX file
---
title: "Understanding SEO in MDX"
description: "A guide on how to optimize MDX pages for search engines"
author: "John Doe"
date: "2025-05-28"
tags: ["SEO", "MDX", "React"]
slug: "/seo-in-mdx"
---
*/

// MDX Components mapper for both built-in and custom components.
// A plain function so server code (e.g. compileMDX in admin actions) can call it outside React.
export function getMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h1: ({ children, ...props }) => (
      <h1 {...props} id={headingId(props.id, children)} className={cn("scroll-mt-24 text-3xl font-bold text-green-300 matrix-glow mt-8 mb-4", props.className)}>
      {children}
      </h1>
    ),
    h2: ({ children, ...props }) => (
      <h2 {...props} id={headingId(props.id, children)} className={cn("scroll-mt-24 text-2xl font-bold text-green-300 matrix-glow mt-8 mb-4 border-b border-green-500/20 pb-2", props.className)}>
        {children}
      </h2>
    ),
    h3: ({ children, ...props }) => (
      <h3 {...props} id={headingId(props.id, children)} className={cn("scroll-mt-24 text-xl font-bold text-green-300  matrix-glow mt-6 mb-3", props.className)}>
        {children}
      </h3>
    ),
    h4: ({ children, ...props }) => (
      <h4 {...props} id={headingId(props.id, children)} className={cn("scroll-mt-24 text-lg font-bold text-green-300 matrix-glow mt-6 mb-2", props.className)}>
        {children}
      </h4>
    ),
    h5: ({ children, ...props }) => (
      <h5 {...props} className={cn("text-base font-bold text-green-300  matrix-glow mt-4 mb-2", props.className)}>
        {children}
      </h5>
    ),
    h6: ({ children, ...props }) => (
      <h6 {...props} className={cn("text-base font-bold text-green-300 mt-4 mb-2", props.className)}>
        {children}
      </h6>
    ),
    p: ({ children, ...props }) => {
      // Check if the children is a code block
      if (typeof children === 'string' && children.startsWith('```')) {
        return <>{children}</>;
      }
      return (
        <p {...props} className={cn("mb-4 leading-relaxed text-green-200/90", props.className)}>
          {children}
        </p>
      );
    },
    a: ({ children, href, ...props }) => {
      if (href?.startsWith('/')) {
        return (
          <Link href={href} className={cn("text-green-400 hover:text-green-300 underline", props.className)} {...props}>
            {children}
          </Link>
        );
      }
      else if (href?.startsWith('https') || href?.startsWith('http')) {
        return (
          <a href={href} className={cn("text-green-400 hover:text-green-300 underline", props.className)} {...props}>
            {children}
          </a>
        );
      }
      else {
        return (
          <Link
            {...props} 
            href={href || ''}
            className={cn("text-green-400 hover:text-green-300 underline", props.className)}>
            {children}
          </Link>
        );
      }
    },
    ul: ({ children, ...props }) => (
      <ul {...props} className={cn("list-disc pl-6 mb-4 space-y-1", props.className)}>
        {children}
      </ul>
    ),
    ol: ({ children, ...props }) => (
      <ol {...props} className={cn("list-decimal pl-6 mb-4 space-y-1", props.className)}>
        {children}
      </ol>
    ),
    li: ({ children, ...props }) => (
      <li {...props} className={cn("mb-1 text-green-200/90", props.className)}>
        {children}
      </li>
    ),
    blockquote: ({ children, ...props }) => (
      <blockquote 
        {...props} 
        className={cn("border-l-4 border-green-500/50 pl-4 py-1 mb-4 text-green-200/80 italic", props.className)}
      >
        {children}
      </blockquote>
    ),
    img: (props) => (
      <Image
        width={50}
        height={50}
        sizes="100vw"
        style={{ width: '50%', height: 'auto' }}
        {...(props as ImageProps)}
      />
    ),
    pre: ({ children, ...props }) => {
      const codeChild = 
        typeof children === 'object' && 
        children && 
        'props' in children &&
        children.props;
    
      if (codeChild) {
        const { className, children: codeContent } = codeChild;
    
        return (
          <CodeBlock className={className}>
            {codeContent}
          </CodeBlock>
        );
      }
    
      return (
        <pre {...props} className={cn("not-prose my-6", props.className)}>
          {children}
        </pre>
      );
    },    
    strong: ({ children, ...props }) => (
      <strong {...props} className="font-bold">
        {children}
      </strong>
    ),
    em: ({ children, ...props }) => (
      <em {...props} className="italic">
        {children}
      </em>
    ),
    del: ({ children, ...props }) => (
      <del {...props} className="line-through">
        {children}
      </del>
    ),
    table: ({ children, ...props }) => (
      <div className="overflow-x-auto mb-6">
        <table {...props} className="min-w-full border-collapse">
          {children}
        </table>
      </div>
    ),
    thead: ({ children, ...props }) => (
      <thead {...props} className="bg-green-900/30 border-b border-green-500/30">
        {children}
      </thead>
    ),
    th: ({ children, ...props }) => (
      <th {...props} className="px-6 py-3 text-left text-sm font-semibold text-green-300">
        {children}
      </th>
    ),
    tr: ({ children, ...props }) => (
      <tr {...props} className="border-b border-green-500/20">
        {children}
      </tr>
    ), 
    td: ({ children, ...props }) => (
      <td {...props} className="px-6 py-4 text-sm">
        {children}
      </td>
    ),
    hr: ({ ...props }) => (
      <hr {...props} className="my-6 border-green-500/20" />
    ),
    GitHubGist,
    MDXImage
  }
};

// Entry point required by @next/mdx for static .mdx pages
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return getMDXComponents(components);
}
