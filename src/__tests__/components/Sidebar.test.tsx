import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Sidebar } from '@/components/Sidebar';

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({
    push: jest.fn(),
    refresh: jest.fn(),
  }),
}));

jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'light',
    setTheme: jest.fn(),
    resolvedTheme: 'light',
  }),
}));

jest.mock('../../lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: null } }),
      signOut: jest.fn().mockResolvedValue({}),
    },
  }),
}));

describe('Sidebar desktop collapse toggle', () => {
  it('keeps keyboard focus on the same toggle button when collapsing and expanding', async () => {
    render(<Sidebar />);

    const collapseButton = screen.getByRole('button', { name: 'Collapse sidebar' });
    collapseButton.focus();
    expect(document.activeElement).toBe(collapseButton);

    fireEvent.click(collapseButton);

    const expandButton = screen.getByRole('button', { name: 'Expand sidebar' });
    expect(expandButton).toBe(collapseButton);
    expect(document.activeElement).toBe(expandButton);

    fireEvent.click(expandButton);

    const reCollapseButton = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(reCollapseButton).toBe(collapseButton);
    expect(document.activeElement).toBe(reCollapseButton);
  });
});
