import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeSegmentedControl } from '@/components/theme-toggle';
import Dashboard from '@/app/page';
import GitHubScannerPage from '@/app/github-scanner/page';
import ScanConsolePage from '@/app/scans/[scanId]/page';
import ReportsListPage from '@/app/reports/page';

const mockSetTheme = jest.fn();
let mockCurrentTheme = 'dark';

jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: mockCurrentTheme,
    resolvedTheme: mockCurrentTheme,
    setTheme: mockSetTheme,
  }),
}));

const mockPush = jest.fn();
const mockRefresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
  useParams: () => ({
    scanId: 'scan-12345678-aaaa',
  }),
}));

const mockRemoveChannel = jest.fn();
const mockSubscribe = jest.fn().mockReturnValue({ id: 'channel' });
const mockChannel = {
  on: jest.fn().mockReturnThis(),
  subscribe: mockSubscribe,
};

jest.mock('../../lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: { email: 'analyst@sentinel.dev' } } }),
      signOut: jest.fn().mockResolvedValue({}),
    },
    channel: jest.fn(() => mockChannel),
    removeChannel: mockRemoveChannel,
  }),
}));

jest.mock('../../components/Toast', () => ({
  useToast: () => ({
    toast: jest.fn(),
  }),
}));

describe('Accessibility migrations across Sentinel views', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCurrentTheme = 'dark';
    Object.defineProperty(window, 'scrollTo', { value: jest.fn(), writable: true });
    Element.prototype.scrollIntoView = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('ThemeSegmentedControl', () => {
    it('renders 24x24px minimum target-size icon buttons with aria-pressed and accessible names', () => {
      render(<ThemeSegmentedControl />);

      const lightBtn = screen.getByRole('button', { name: 'Light mode' });
      const darkBtn = screen.getByRole('button', { name: 'Dark mode' });
      const systemBtn = screen.getByRole('button', { name: 'System theme' });

      expect(lightBtn).toHaveClass('min-h-6', 'min-w-6');
      expect(darkBtn).toHaveClass('min-h-6', 'min-w-6');
      expect(systemBtn).toHaveClass('min-h-6', 'min-w-6');

      expect(lightBtn).toHaveAttribute('aria-pressed', 'false');
      expect(darkBtn).toHaveAttribute('aria-pressed', 'true');
      expect(systemBtn).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(lightBtn);
      expect(mockSetTheme).toHaveBeenCalledWith('light');
    });
  });

  describe('Dashboard (src/app/page.tsx)', () => {
    it('renders domain-specific row ActionLinks and an accessible modal close IconButton', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          scans: [
            { id: 'scan-11111111', status: 'COMPLETED', target: 'https://alpha.example.com' },
            { id: 'scan-22222222', status: 'RECON', target: 'https://beta.example.com' },
          ],
          technologies: [],
          findings: [],
          confirmedFindings: [],
        }),
      }) as jest.Mock;

      render(<Dashboard />);

      const alphaConsole = await screen.findByRole('link', {
        name: 'Live Scan Console for https://alpha.example.com',
      });
      const alphaReport = screen.getByRole('link', {
        name: 'Audit Report for https://alpha.example.com',
      });
      const betaConsole = screen.getByRole('link', {
        name: 'Live Scan Console for https://beta.example.com',
      });

      expect(alphaConsole).toHaveClass('min-h-6', 'min-w-6');
      expect(alphaReport).toHaveClass('min-h-6', 'min-w-6');
      expect(betaConsole).toHaveAttribute('href', '/scans/scan-22222222');

      fireEvent.click(screen.getByRole('button', { name: 'New Scan' }));
      const closeBtn = screen.getByRole('button', { name: 'Close scan modal' });
      expect(closeBtn).toHaveClass('min-h-6', 'min-w-6');
      expect(closeBtn.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('GitHub Scanner (src/app/github-scanner/page.tsx)', () => {
    it('renders accessible icon buttons, keyboard-revealed copy file path, and contextual history links', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          secrets: [
            {
              id: 'sec-1',
              scanId: 'scan-aaaa1111',
              title: 'AWS Key',
              severity: 'critical',
              confidence: 98,
              reasoning: 'Verified live',
              detector: 'AWS',
              fileLocation: 'src/config/keys.ts',
              commit: 'abcdef123456',
              author: 'dev@example.com',
              secretSnippet: 'AKIAIOSFODNN7EXAMPLE',
              verifiedLive: true,
              triageStatus: 'CONFIRMED',
              confirmed: true,
              isFalsePositive: false,
              repoTarget: 'https://github.com/acme/payments',
              createdAt: '2026-01-01T00:00:00Z',
            },
          ],
          scans: [
            {
              id: 'scan-aaaa1111',
              target: 'https://github.com/acme/payments',
              status: 'COMPLETED',
              started_at: '2026-01-01T00:00:00Z',
              completed_at: '2026-01-01T00:02:00Z',
              duration: '2m',
              secretsCount: 1,
              verifiedCount: 1,
            },
            {
              id: 'scan-bbbb2222',
              target: 'https://github.com/acme/auth',
              status: 'SECRETS',
              started_at: '2026-01-02T00:00:00Z',
              completed_at: null,
              duration: '1m',
              secretsCount: 0,
              verifiedCount: 0,
            },
          ],
          stats: {
            totalSecrets: 1,
            verifiedLive: 1,
            patternMatches: 0,
            falsePositives: 0,
            criticalCount: 1,
            reposScanned: 2,
          },
          detectors: [{ name: 'AWS', count: 1 }],
        }),
      }) as jest.Mock;

      render(<GitHubScannerPage />);

      const copyPathBtn = await screen.findByRole('button', {
        name: 'Copy file path src/config/keys.ts',
      });
      expect(copyPathBtn).toHaveClass(
        'min-h-6',
        'min-w-6',
        'group-focus-within:opacity-100',
        'focus-visible:opacity-100'
      );

      const revealBtn = screen.getByRole('button', { name: 'Reveal secret for AWS' });
      expect(revealBtn).toHaveClass('min-h-6', 'min-w-6');
      expect(revealBtn).toHaveAttribute('aria-pressed', 'false');

      const copySnippetBtn = screen.getByRole('button', {
        name: 'Copy secret snippet for AWS',
      });
      expect(copySnippetBtn).toHaveClass('min-h-6', 'min-w-6');

      const reportLink = screen.getByRole('link', {
        name: 'View Audit Report for acme/payments',
      });
      expect(reportLink).toHaveClass('min-h-6', 'min-w-6');

      // Type in search box to reveal Clear search button
      const searchInput = screen.getByPlaceholderText('Search file, commit, key...');
      fireEvent.change(searchInput, { target: { value: 'AWS' } });
      const clearBtn = screen.getByRole('button', { name: 'Clear search' });
      expect(clearBtn).toHaveClass('min-h-6', 'min-w-6');

      // Switch to history tab
      fireEvent.click(screen.getByRole('button', { name: /Scan History/i }));

      const copyScanIdBtn = await screen.findByRole('button', {
        name: 'Copy Scan ID scan-aaaa1111',
      });
      expect(copyScanIdBtn).toHaveClass('min-h-6', 'min-w-6');

      const reportHistoryLink = screen.getByRole('link', {
        name: 'Report for acme/payments (scan scan-aaa)',
      });
      expect(reportHistoryLink).not.toHaveAttribute('aria-label');
      expect(reportHistoryLink).toHaveAttribute('href', '/reports/scan-aaaa1111');

      const liveConsoleLink = screen.getByRole('link', {
        name: 'Live Console for acme/auth (scan scan-bbb)',
      });
      expect(liveConsoleLink).not.toHaveAttribute('aria-label');
      expect(liveConsoleLink).toHaveAttribute('href', '/scans/scan-bbbb2222');
    });
  });

  describe('Scan Console (src/app/scans/[scanId]/page.tsx)', () => {
    it('renders accessible external target link, responsive refresh button, terminal actions, and endpoint links', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          scan: {
            id: 'scan-12345678-aaaa',
            target: 'https://target.example.com',
            base_url: 'https://target.example.com',
            target_type: 'web',
            status: 'RECON',
            started_at: '2026-01-01T00:00:00Z',
            completed_at: null,
            created_at: '2026-01-01T00:00:00Z',
          },
          events: [],
          discovered_urls: [
            {
              id: 'url-1',
              url: 'https://target.example.com/api/v1/users',
              method: 'GET',
              status_code: 200,
              created_at: '2026-01-01T00:00:05Z',
            },
          ],
          discovered_technologies: [],
          candidate_findings: [],
          confirmed_findings: [],
        }),
      }) as jest.Mock;

      render(<ScanConsolePage />);

      const targetLink = await screen.findByRole('link', {
        name: 'Open https://target.example.com in new tab',
      });
      expect(targetLink).toHaveClass('min-h-6', 'min-w-6');
      expect(targetLink).toHaveAttribute('target', '_blank');

      const refreshBtn = screen.getByRole('button', { name: 'Refresh scan state' });
      expect(refreshBtn).toHaveClass('min-h-6', 'min-w-6');
      expect(refreshBtn).toHaveAttribute('aria-label', 'Refresh scan state');

      const copyLogsBtn = screen.getByRole('button', { name: 'Copy logs to clipboard' });
      const downloadLogsBtn = screen.getByRole('button', { name: 'Download log file' });
      const clearLogsBtn = screen.getByRole('button', { name: 'Clear display view' });

      expect(copyLogsBtn).toHaveClass('min-h-6', 'min-w-6');
      expect(downloadLogsBtn).toHaveClass('min-h-6', 'min-w-6');
      expect(clearLogsBtn).toHaveClass('min-h-6', 'min-w-6');

      const endpointLink = screen.getByRole('link', {
        name: 'Open endpoint https://target.example.com/api/v1/users',
      });
      expect(endpointLink).toHaveClass('min-h-6', 'min-w-6');
      expect(endpointLink).toHaveAttribute('href', 'https://target.example.com/api/v1/users');
    });
  });

  describe('Reports List (src/app/reports/page.tsx)', () => {
    it('appends unique domain and scan context to repeated JSON and View Full Report links', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          reports: [
            {
              id: 'rep-1',
              scan_id: '1111aaaa-0000',
              title: 'Report 1',
              summary: 'Summary 1',
              created_at: '2026-01-01T00:00:00Z',
              scans: {
                id: '1111aaaa-0000',
                status: 'COMPLETED',
                target: 'https://app.example.com',
                started_at: '2026-01-01T00:00:00Z',
                completed_at: '2026-01-01T00:05:00Z',
                targets: { domain: 'app.example.com', base_url: 'https://app.example.com' },
              },
            },
            {
              id: 'rep-2',
              scan_id: '2222bbbb-0000',
              title: 'Report 2',
              summary: 'Summary 2',
              created_at: '2026-01-02T00:00:00Z',
              scans: {
                id: '2222bbbb-0000',
                status: 'COMPLETED',
                target: 'https://api.example.com',
                started_at: '2026-01-02T00:00:00Z',
                completed_at: '2026-01-02T00:05:00Z',
                targets: { domain: 'api.example.com', base_url: 'https://api.example.com' },
              },
            },
          ],
        }),
      }) as jest.Mock;

      render(<ReportsListPage />);

      await waitFor(() => {
        expect(
          screen.getByRole('link', { name: 'JSON for https://app.example.com (scan 1111aaaa)' })
        ).toBeInTheDocument();
      });

      const appReportLink = screen.getByRole('link', {
        name: 'View Full Report for https://app.example.com (scan 1111aaaa)',
      });
      const apiJsonLink = screen.getByRole('link', {
        name: 'JSON for https://api.example.com (scan 2222bbbb)',
      });
      const apiReportLink = screen.getByRole('link', {
        name: 'View Full Report for https://api.example.com (scan 2222bbbb)',
      });

      expect(appReportLink).not.toHaveAttribute('aria-label');
      expect(apiJsonLink).not.toHaveAttribute('aria-label');
      expect(apiReportLink).not.toHaveAttribute('aria-label');
      expect(appReportLink).toHaveAttribute('href', '/reports/1111aaaa-0000');
      expect(apiJsonLink).toHaveAttribute('href', '/api/reports/2222bbbb-0000?download=json');
    });
  });
});
