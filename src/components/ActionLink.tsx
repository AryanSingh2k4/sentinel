'use client';

import * as React from 'react';
import Link, { type LinkProps } from 'next/link';
import { cn } from '@/lib/utils/cn';
import { markDecorativeIcons } from '@/components/IconButton';

type ActionLinkAccessibleProps =
  | {
      /** Explicit accessible name for icon-only links (bound to `aria-label`, WCAG ARIA8). */
      label: string;
      context?: never;
      /** Enforce 24x24px minimum target size; defaults to true when `label` is used. */
      iconOnly?: boolean;
    }
  | {
      /** Screen-reader-only target context appended after visible link text (WCAG G91 / H30). */
      context: string;
      label?: never;
      iconOnly?: false;
    };

type BaseAnchorProps = Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  'href' | 'aria-label'
>;

export type ActionLinkProps = BaseAnchorProps &
  ActionLinkAccessibleProps & {
    href: string;
    /** Force rendering as an external `<a>` anchor instead of Next.js `<Link>`. */
    external?: boolean;
    /** Next.js Link prefetch option (ignored for external links). */
    prefetch?: LinkProps['prefetch'];
    children: React.ReactNode;
  };

function isExternalHref(href: string): boolean {
  return /^(https?:|mailto:|tel:)/i.test(href);
}

export const ActionLink = React.forwardRef<HTMLAnchorElement, ActionLinkProps>(
  function ActionLink(
    {
      href,
      external,
      prefetch,
      label,
      context,
      iconOnly,
      className,
      target,
      rel,
      children,
      ...props
    },
    ref
  ) {
    const isIconOnly = Boolean(iconOnly || label !== undefined);
    const useExternalAnchor = Boolean(
      external || target === '_blank' || isExternalHref(href)
    );

    if (process.env.NODE_ENV !== 'production') {
      if (label !== undefined && !label.trim()) {
        console.warn('ActionLink requires a non-empty `label` prop.');
      }
      if (context !== undefined && !context.trim()) {
        console.warn('ActionLink requires a non-empty `context` prop.');
      }
    }

    const mergedClassName = cn(
      'inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
      isIconOnly && 'min-h-6 min-w-6',
      className
    );

    const content = (
      <>
        {markDecorativeIcons(children)}
        {context ? <span className="sr-only"> {context}</span> : null}
      </>
    );

    if (useExternalAnchor) {
      const resolvedRel =
        target === '_blank' ? (rel ?? 'noopener noreferrer') : rel;

      return (
        <a
          ref={ref}
          href={href}
          target={target}
          rel={resolvedRel}
          aria-label={label}
          className={mergedClassName}
          {...props}
        >
          {content}
        </a>
      );
    }

    return (
      <Link
        ref={ref}
        href={href}
        prefetch={prefetch}
        target={target}
        rel={rel}
        aria-label={label}
        className={mergedClassName}
        {...props}
      >
        {content}
      </Link>
    );
  }
);
