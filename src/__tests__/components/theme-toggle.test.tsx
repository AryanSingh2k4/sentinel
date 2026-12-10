import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeToggle, ThemeSegmentedControl } from '@/components/theme-toggle';

const mockSetTheme = jest.fn();
let mockTheme = 'light';
let mockResolvedTheme = 'light';

jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: mockTheme,
    resolvedTheme: mockResolvedTheme,
    setTheme: (next: string) => {
      mockTheme = next;
      mockResolvedTheme = next === 'dark' ? 'dark' : 'light';
      mockSetTheme(next);
    },
  }),
}));

describe('ThemeToggle', () => {
  beforeEach(() => {
    mockTheme = 'light';
    mockResolvedTheme = 'light';
    mockSetTheme.mockClear();
  });

  it('renders menu and menuitemradio items with aria-checked, closes on Escape, and returns focus', async () => {
    render(<ThemeToggle />);

    const trigger = await screen.findByRole('button', { name: 'Toggle theme' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    const lightItem = screen.getByRole('menuitemradio', { name: 'Light' });
    const darkItem = screen.getByRole('menuitemradio', { name: 'Dark' });
    const systemItem = screen.getByRole('menuitemradio', { name: 'System' });

    expect(lightItem).toHaveAttribute('aria-checked', 'true');
    expect(darkItem).toHaveAttribute('aria-checked', 'false');
    expect(systemItem).toHaveAttribute('aria-checked', 'false');

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveFocus();
    });

    fireEvent.click(trigger);
    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Dark' }));

    await waitFor(() => {
      expect(mockSetTheme).toHaveBeenCalledWith('dark');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  });
});

describe('ThemeSegmentedControl', () => {
  beforeEach(() => {
    mockTheme = 'light';
    mockResolvedTheme = 'light';
    mockSetTheme.mockClear();
  });

  it('renders a labeled group with explicit accessible names and aria-pressed states', async () => {
    const { rerender } = render(<ThemeSegmentedControl />);

    const group = await screen.findByRole('group', { name: 'Theme preference' });
    expect(group).toBeInTheDocument();

    const lightBtn = screen.getByRole('button', { name: 'Light mode' });
    const darkBtn = screen.getByRole('button', { name: 'Dark mode' });
    const systemBtn = screen.getByRole('button', { name: 'System preference' });

    expect(lightBtn).toHaveAttribute('aria-pressed', 'true');
    expect(darkBtn).toHaveAttribute('aria-pressed', 'false');
    expect(systemBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(darkBtn);
    expect(mockSetTheme).toHaveBeenCalledWith('dark');

    rerender(<ThemeSegmentedControl />);
    expect(screen.getByRole('button', { name: 'Dark mode' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Light mode' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });
});
