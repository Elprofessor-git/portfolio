import React from 'react';
import type { MDXComponents } from 'mdx/types';
import { IconLink, IconExternalLink } from '@tabler/icons-react';
import CodeBlock from './CodeBlock';
import Callout from './Callout';
import MDXImage from './MDXImage';

// ─── Ancre de heading ─────────────────────────────────────────────────────────

function HeadingAnchor({ id }: { id?: string }) {
  if (!id) return null;
  return (
    <a
      href={`#${id}`}
      aria-label={`Lien vers la section ${id}`}
      className="absolute -left-6 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      tabIndex={-1}
    >
      <IconLink
        size={16}
        className="text-gray-400 hover:text-indigo-500"
        aria-hidden
      />
    </a>
  );
}

// ─── Headings ─────────────────────────────────────────────────────────────────

function H2({
  children,
  id,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      id={id}
      className="group relative scroll-mt-24 text-2xl font-bold tracking-tight"
      {...props}
    >
      <HeadingAnchor id={id} />
      {children}
    </h2>
  );
}

function H3({
  children,
  id,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      id={id}
      className="group relative scroll-mt-24 text-xl font-semibold"
      {...props}
    >
      <HeadingAnchor id={id} />
      {children}
    </h3>
  );
}

// ─── Lien externe ─────────────────────────────────────────────────────────────

interface SmartLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href?: string;
  children?: React.ReactNode;
}

function isExternal(href?: string): boolean {
  return !!href && /^https?:\/\//.test(href);
}

function SmartLink({ href, children, ...rest }: SmartLinkProps) {
  if (!href) return <span {...rest}>{children}</span>;

  if (!isExternal(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
      {...rest}
    >
      {children}
      <IconExternalLink
        size={13}
        className="inline-block shrink-0 translate-y-[-1px]"
        aria-label="(lien externe)"
      />
    </a>
  );
}

// ─── Map des composants MDX ───────────────────────────────────────────────────

export function getMDXComponents(overrides?: MDXComponents): MDXComponents {
  return {
    pre:    ({ children, ...props }) => <CodeBlock {...props}>{children}</CodeBlock>,
    img:    (props) => <MDXImage {...(props as React.ImgHTMLAttributes<HTMLImageElement>)} src={props.src ?? ''} />,
    a:      (props) => <SmartLink {...props} />,
    h2:     (props) => <H2 {...(props as React.HTMLAttributes<HTMLHeadingElement>)} />,
    h3:     (props) => <H3 {...(props as React.HTMLAttributes<HTMLHeadingElement>)} />,
    Callout,
    ...overrides,
  };
}

// ─── Exports individuels ──────────────────────────────────────────────────────

export { CodeBlock, Callout, MDXImage, SmartLink, H2, H3 };
