import type { MDXComponents } from 'mdx/types';
import { CodeBlock, Callout, MDXImage, SmartLink, H2, H3 } from '@/components/mdx/MDXComponents';

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    pre:    ({ children, ...props }) => <CodeBlock {...props}>{children}</CodeBlock>,
    img:    (props) => <MDXImage src={props.src ?? ''} alt={props.alt} title={props.title} />,
    h2:     (props) => <H2 {...(props as React.HTMLAttributes<HTMLHeadingElement>)} />,
    h3:     (props) => <H3 {...(props as React.HTMLAttributes<HTMLHeadingElement>)} />,
    a:      (props) => <SmartLink {...props} />,
    Callout,
    ...components,
  };
}
