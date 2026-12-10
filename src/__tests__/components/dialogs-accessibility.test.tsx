import '@testing-library/jest-dom';
import React from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Sidebar } from '@/components/Sidebar';
import { CommandPalette } from '@/components/CommandPalette';
import { ToastProvider } from '@/components/Toast';
import DashboardPage from '@/app/page';
import GitHubScannerPage from '@/app/github-scanner/page';
import ScanDetailPage from '@/app/scans/[scanId]/page';

const mockPush = jest.fn();
const mockRefresh = jest.fn();
const mockSetTheme = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
  usePathname: () => '/',
  useParams: () => ({ scanId: 'scan-123' }),
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'light',
    setTheme: mockSetTheme,
  }),
}));

jest.mock('../../lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: { email: 'operator@sentinel.dev' } },
      }),
      signOut: jest.fn().mockResolvedValue({}),
    },
    channel: jest.fn(() => {
      const channelObj: {
        on: jest.Mock;
        subscribe: jest.Mock;
      } = {
        on: jest.fn(),
        subscribe: jest.fn(),
      };
      channelObj.on.mockReturnValue(channelObj);
      channelObj.subscribe.mockReturnValue(channelObj);
      return channelObj;
    }),
    removeChannel: jest.fn(),
  }),
}));

// jsdom polyfills used by Base UI focus/layout checks
beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = jest.fn();
  }
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Accessible @base-ui/react Dialog & AlertDialog overlays', () => {
  describe('1. Sidebar mobile drawer', () => {
    it('unmounts closed mobile drawer links, exposes dialog ARIA when open, traps focus, and restores focus on Escape', async () => {
      render(<Sidebar />);

      const openButton = screen.getByRole('button', { name: 'Open navigation' });
      expect(openButton).toHaveAttribute('aria-expanded', 'false');

      // Closed mobile drawer (#app-sidebar) is unmounted from DOM
      expect(document.getElementById('app-sidebar')).not.toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      // Open the mobile drawer
      openButton.focus();
      fireEvent.click(openButton);

      const dialog = await screen.findByRole('dialog', { name: 'Navigation' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAttribute('id', 'app-sidebar');
      expect(openButton).toHaveAttribute('aria-expanded', 'true');

      // Close button inside mobile drawer has an accessible name
      const closeButton = within(dialog).getByRole('button', {
        name: 'Close navigation',
      });
      expect(closeButton).toBeInTheDocument();

      // Focus moves inside the dialog (focus trap active)
      await waitFor(() => {
        expect(dialog.contains(document.activeElement)).toBe(true);
      });

      // Escape closes the drawer, unmounts links, and restores focus to trigger
      fireEvent.keyDown(document.activeElement || dialog, { key: 'Escape' });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      expect(document.getElementById('app-sidebar')).not.toBeInTheDocument();
      await waitFor(() => {
        expect(document.activeElement).toBe(openButton);
      });
    });
  });

  describe('2. CommandPalette dialog & combobox', () => {
    it('exposes dialog + combobox/listbox ARIA, scopes Enter to input vs focused button, and restores focus on Escape', async () => {
      render(
        <div>
          <button type="button">Outside Trigger</button>
          <CommandPalette />
        </div>
      );

      const outsideTrigger = screen.getByRole('button', {
        name: 'Outside Trigger',
      });
      outsideTrigger.focus();
      expect(document.activeElement).toBe(outsideTrigger);

      // Open with Cmd+K
      fireEvent.keyDown(document, { key: 'k', metaKey: true });

      const dialog = await screen.findByRole('dialog', {
        name: 'Command palette',
      });
      expect(dialog).toHaveAttribute('aria-modal', 'true');

      const combobox = within(dialog).getByRole('combobox', {
        name: 'Search commands',
      });
      expect(combobox).toHaveAttribute('aria-expanded', 'true');
      expect(combobox).toHaveAttribute(
        'aria-controls',
        'command-palette-listbox'
      );
      expect(combobox).toHaveAttribute(
        'aria-activedescendant',
        'command-palette-option-dashboard'
      );

      const listbox = within(dialog).getByRole('listbox', { name: 'Commands' });
      const options = within(listbox).getAllByRole('option');
      expect(options.length).toBeGreaterThan(2);
      expect(options[0]).toHaveAttribute('aria-selected', 'true');

      // Focus starts on the combobox input
      await waitFor(() => {
        expect(document.activeElement).toBe(combobox);
      });

      // ArrowDown advances aria-activedescendant
      fireEvent.keyDown(combobox, { key: 'ArrowDown' });
      expect(combobox).toHaveAttribute(
        'aria-activedescendant',
        'command-palette-option-github'
      );
      expect(options[1]).toHaveAttribute('aria-selected', 'true');

      // Pressing Enter in combobox runs the active option (GitHub Scanner)
      fireEvent.keyDown(combobox, { key: 'Enter' });
      expect(mockPush).toHaveBeenCalledWith('/github-scanner');
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(document.activeElement).toBe(outsideTrigger);
      });

      // Re-open and verify Enter on a focused button runs THAT button (not activeIndex)
      mockPush.mockClear();
      fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
      const reopenedDialog = await screen.findByRole('dialog', {
        name: 'Command palette',
      });
      const reportsOption = within(reopenedDialog).getByRole('option', {
        name: /Reports/i,
      });
      act(() => {
        reportsOption.focus();
      });
      // Native Enter on button triggers click; verify Enter does not double-fire or hijack
      fireEvent.keyDown(reportsOption, { key: 'Enter' });
      expect(mockPush).not.toHaveBeenCalledWith('/');
      fireEvent.click(reportsOption);
      expect(mockPush).toHaveBeenCalledWith('/reports');

      // Re-open and test Escape dismissal + focus restoration
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      outsideTrigger.focus();
      fireEvent.keyDown(document, { key: 'k', metaKey: true });
      const thirdDialog = await screen.findByRole('dialog', {
        name: 'Command palette',
      });
      fireEvent.keyDown(document.activeElement || thirdDialog, {
        key: 'Escape',
      });
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(document.activeElement).toBe(outsideTrigger);
      });
    });
  });

  describe('3. Dashboard New Scan modal', () => {
    it('exposes dialog role, aria-modal, DialogTitle, Close modal aria-label, Escape dismissal, and restores focus', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          scans: [],
          technologies: [],
          findings: [],
          confirmedFindings: [],
        }),
      }) as jest.Mock;

      render(
        <ToastProvider>
          <DashboardPage />
        </ToastProvider>
      );

      const newScanButton = await screen.findByRole('button', {
        name: /New Scan/i,
      });
      newScanButton.focus();
      fireEvent.click(newScanButton);

      const dialog = await screen.findByRole('dialog', {
        name: 'Initiate Security Assessment',
      });
      expect(dialog).toHaveAttribute('aria-modal', 'true');

      const closeButton = within(dialog).getByRole('button', {
        name: 'Close modal',
      });
      expect(closeButton).toBeInTheDocument();

      await waitFor(() => {
        expect(dialog.contains(document.activeElement)).toBe(true);
      });

      fireEvent.keyDown(document.activeElement || dialog, { key: 'Escape' });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(document.activeElement).toBe(newScanButton);
      });
    });
  });

  describe('4. GitHub Scanner Secret Detail modal', () => {
    it('exposes dialog role, aria-modal, DialogTitle, Escape dismissal, and restores focus to the invoking row', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          metrics: {
            totalRepositoriesAudited: 1,
            verifiedActiveKeysCount: 1,
            totalSecretsCount: 1,
            falsePositivesFilteredCount: 0,
            detectorBreakdown: { AWS: 1 },
          },
          secrets: [
            {
              id: 'secret-1234567890abcdef',
              scanId: 'scan-999',
              repoTarget: 'https://github.com/acme/repo',
              detector: 'AWS',
              verifiedLive: true,
              fileLocation: '.env',
              commit: 'abc1234',
              author: 'dev@acme.io',
              secretSnippet: 'AKIA***REDACTED***',
              confidence: 99,
              isFalsePositive: false,
              reasoning: 'Verified active credential',
              createdAt: '2026-01-01T00:00:00Z',
            },
          ],
          scans: [],
        }),
      }) as jest.Mock;

      render(<GitHubScannerPage />);

      const inspectButton = await screen.findByRole('button', {
        name: 'Inspect',
      });
      inspectButton.focus();
      fireEvent.click(inspectButton);

      const dialog = await screen.findByRole('dialog', {
        name: 'AWS Secret Details',
      });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(
        within(dialog).getByRole('button', { name: 'Close detail panel' })
      ).toBeInTheDocument();

      await waitFor(() => {
        expect(dialog.contains(document.activeElement)).toBe(true);
      });

      fireEvent.keyDown(document.activeElement || dialog, { key: 'Escape' });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(document.activeElement).toBe(inspectButton);
      });
    });
  });

  describe('5. Scan Detail Cancel Scan alertdialog', () => {
    it('exposes alertdialog role, aria-modal, focuses Continue Scan initially, blocks Escape while cancelling, and restores focus', async () => {
      let resolveCancelFetch: ((value: unknown) => void) | null = null;

      global.fetch = jest.fn().mockImplementation((url: string, init?: RequestInit) => {
        if (init?.method === 'PATCH') {
          return new Promise((resolve) => {
            resolveCancelFetch = resolve;
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            scan: {
              id: 'scan-123',
              target: 'https://app.example.com',
              base_url: 'https://app.example.com',
              target_type: 'web',
              status: 'ATTACK',
              started_at: '2026-01-01T00:00:00Z',
            },
            events: [],
            discovered_urls: [],
            discovered_technologies: [],
            candidate_findings: [],
            confirmed_findings: [],
          }),
        });
      }) as jest.Mock;

      render(
        <ToastProvider>
          <ScanDetailPage />
        </ToastProvider>
      );

      const cancelTriggers = await screen.findAllByRole('button', {
        name: /Cancel Scan/i,
      });
      const triggerButton = cancelTriggers[0];
      triggerButton.focus();
      fireEvent.click(triggerButton);

      const alertDialog = await screen.findByRole('alertdialog', {
        name: 'Confirm Scan Cancellation',
      });
      expect(alertDialog).toHaveAttribute('aria-modal', 'true');
      expect(alertDialog).toHaveAccessibleDescription(
        /Are you sure you want to stop the autonomous agents/i
      );

      // Initial focus must land on the safe Continue Scan button
      const continueButton = within(alertDialog).getByRole('button', {
        name: 'Continue Scan',
      });
      await waitFor(() => {
        expect(document.activeElement).toBe(continueButton);
      });

      // Pressing Escape while NOT cancelling closes the alertdialog and restores focus
      fireEvent.keyDown(continueButton, { key: 'Escape' });
      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(document.activeElement).toBe(triggerButton);
      });

      // Re-open and initiate cancellation; Escape must NOT close while cancelling is true
      fireEvent.click(triggerButton);
      const activeAlertDialog = await screen.findByRole('alertdialog', {
        name: 'Confirm Scan Cancellation',
      });
      const haltButton = within(activeAlertDialog).getByRole('button', {
        name: /Halt Scan/i,
      });
      fireEvent.click(haltButton);

      await waitFor(() => {
        expect(
          within(activeAlertDialog).getByRole('button', {
            name: /Stopping Agents/i,
          })
        ).toBeDisabled();
      });

      // Attempt Escape while cancelling -> alertdialog remains open
      fireEvent.keyDown(activeAlertDialog, { key: 'Escape' });
      expect(
        screen.getByRole('alertdialog', { name: 'Confirm Scan Cancellation' })
      ).toBeInTheDocument();

      // Resolve cancel request cleanly
      const resolveCancel = resolveCancelFetch as ((value: unknown) => void) | null;
      resolveCancel?.({
        ok: true,
        json: async () => ({ status: 'CANCELLED' }),
      });

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });
    });
  });
});
