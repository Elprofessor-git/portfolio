import { compileMDX as _compileMDX } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import remarkToc from 'remark-toc';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeShiki from '@shikijs/rehype';
import type { ReactNode } from 'react';
import type { Heading } from '@/types/project';
import { extractTocHeadings } from './toc';

export async function compileMDX(
  content: string,
): Promise<{ content: ReactNode; headings: Heading[] }> {
  const { content: rendered } = await _compileMDX({
    source: content,
    options: {
      mdxOptions: {
        remarkPlugins: [remarkGfm, remarkToc],
        rehypePlugins: [
          rehypeSlug,
          rehypeAutolinkHeadings,
          [rehypeShiki, { theme: 'github-dark' }],
        ],
      },
    },
  });

  return { content: rendered, headings: extractHeadings(content) };
}

export function extractHeadings(raw: string): Heading[] {
  return extractTocHeadings(raw);
}
