import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { RefreshCw, X } from 'lucide-react';
import { IconButton } from '@/components/IconButton';

describe('IconButton', () => {
  it('enforces 24x24px minimum target size, default type="button", aria-label, and focus-visible ring', () => {
    const onClick = jest.fn();
    render(
      <IconButton label="Close scan modal" onClick={onClick}>
        <X className="h-4 w-4" />
      </IconButton>
    );

    const button = screen.getByRole('button', { name: 'Close scan modal' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-label', 'Close scan modal');
    expect(button).toHaveClass('min-h-6', 'min-w-6', 'focus-visible:ring-2');

    const svg = button.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('marks inline svg children as aria-hidden while keeping responsive text spans untouched', () => {
    render(
      <IconButton label="Refresh scan state">
        <RefreshCw className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Refresh</span>
      </IconButton>
    );

    const button = screen.getByRole('button', { name: 'Refresh scan state' });
    expect(button).toHaveClass('min-h-6', 'min-w-6');

    const svg = button.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');

    const textSpan = screen.getByText('Refresh');
    expect(textSpan).not.toHaveAttribute('aria-hidden');
  });

  it('supports aria-pressed state and custom type overrides', () => {
    render(
      <IconButton label="Dark mode" aria-pressed={true} type="submit">
        <svg viewBox="0 0 24 24" />
      </IconButton>
    );

    const button = screen.getByRole('button', { name: 'Dark mode' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('type', 'submit');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('rejects missing label prop at TypeScript compile time', () => {
    // @ts-expect-error label is required on IconButton
    const invalidElement = <IconButton onClick={() => {}}><X /></IconButton>;
    expect(invalidElement).toBeDefined();
  });
});
