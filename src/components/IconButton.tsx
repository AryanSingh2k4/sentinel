'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * Recursively marks SVG and custom icon component children as decorative
 * (`aria-hidden="true"`) while leaving text elements (e.g. `<span>`) untouched.
 */
export function markDecorativeIcons(children: React.ReactNode): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) {
      return child;
    }

    if (child.type === React.Fragment) {
      const fragmentProps = child.props as { children?: React.ReactNode };
      return React.createElement(
        React.Fragment,
        null,
        markDecorativeIcons(fragmentProps.children)
      );
    }

    if (child.type === 'svg' || typeof child.type !== 'string') {
      return React.cloneElement(
        child as React.ReactElement<React.AriaAttributes>,
        { 'aria-hidden': true }
      );
    }

    return child;
  });
}

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** Required programmatic accessible name bound to `aria-label` (WCAG 4.1.2 / ARIA14). */
  label: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    { label, type = 'button', className, children, ...props },
    ref
  ) {
    if (process.env.NODE_ENV !== 'production' && !label.trim()) {
      console.warn('IconButton requires a non-empty `label` prop.');
    }

    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        className={cn(
          'inline-flex min-h-6 min-w-6 items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
          className
        )}
        {...props}
      >
        {markDecorativeIcons(children)}
      </button>
    );
  }
);
