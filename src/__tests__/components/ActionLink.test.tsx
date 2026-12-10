import '@testing-library/jest-dom';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { Activity, ExternalLink } from 'lucide-react';
import { ActionLink } from '@/components/ActionLink';

describe('ActionLink', () => {
  it('renders an internal icon-only link with min-h-6 min-w-6, aria-label, and aria-hidden icon', () => {
    render(
      <ActionLink href="/scans/scan-123" label="Live Scan Console for app.example.com">
        <Activity className="h-3.5 w-3.5" />
      </ActionLink>
    );

    const link = screen.getByRole('link', {
      name: 'Live Scan Console for app.example.com',
    });
    expect(link).toHaveAttribute('href', '/scans/scan-123');
    expect(link).toHaveAttribute('aria-label', 'Live Scan Console for app.example.com');
    expect(link).toHaveClass('min-h-6', 'min-w-6', 'focus-visible:ring-2');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders an external anchor with rel="noopener noreferrer" when target="_blank"', () => {
    render(
      <ActionLink
        external
        href="https://app.example.com/login"
        target="_blank"
        label="Open endpoint https://app.example.com/login"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </ActionLink>
    );

    const link = screen.getByRole('link', {
      name: 'Open endpoint https://app.example.com/login',
    });
    expect(link).toHaveAttribute('href', 'https://app.example.com/login');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveClass('min-h-6', 'min-w-6');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders visible link text paired with an sr-only context span instead of overriding with aria-label', () => {
    render(
      <ActionLink href="/reports/scan-456" context="for app.example.com">
        <span>View Full Report</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </ActionLink>
    );

    const link = screen.getByRole('link', {
      name: 'View Full Report for app.example.com',
    });
    expect(link).not.toHaveAttribute('aria-label');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    const srOnly = link.querySelector('.sr-only');
    expect(srOnly).not.toBeNull();
    expect(srOnly).toHaveTextContent('for app.example.com');
  });

  it('rejects missing label/context props and conflicting label+context props at TypeScript compile time', () => {
    // @ts-expect-error either label or context is required on ActionLink
    const missingBoth = <ActionLink href="/reports/1"><span>Report</span></ActionLink>;
    // @ts-expect-error label and context cannot both be provided
    const bothProvided = <ActionLink href="/reports/1" label="Report" context="for app.example.com"><span>Report</span></ActionLink>;
    expect(missingBoth).toBeDefined();
    expect(bothProvided).toBeDefined();
  });
});
