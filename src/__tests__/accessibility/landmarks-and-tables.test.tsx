import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { SkipLink } from '@/components/SkipLink';
import { StandaloneMain } from '@/components/StandaloneMain';
import { BreadcrumbNav } from '@/components/BreadcrumbNav';
import { SemanticTable } from '@/components/SemanticTable';
import { AppShell } from '@/components/AppShell';
import { Sidebar } from '@/components/Sidebar';
import Loading from '@/app/loading';
import NotFound from '@/app/not-found';
import ErrorPage from '@/app/error';
import LoginPage from '@/app/login/page';
import UpdatePasswordPage from '@/app/auth/update-password/page';
import Dashboard from '@/app/page';
import GitHubScannerPage from '@/app/github-scanner/page';
import ReportsListPage from '@/app/reports/page';
import ReportPage from '@/app/reports/[scanId]/page';
import ScanConsolePage from '@/app/scans/[scanId]/page';

let mockPathname = '/';
let mockParams: Record<string, string> = { scanId: '12345678-1234-1234-1234-1234567890ab' };

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: jest.fn(),
    refresh: jest.fn(),
    replace: jest.fn(),
  }),
  useParams: () => mockParams,
}));

jest.mock('next-themes', () => ({
  useTheme: () => ({
    theme: 'light',
    resolvedTheme: 'light',
    setTheme: jest.fn(),
  }),
}));

jest.mock('../../lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: { email: 'ops@sentinel.test' } } }),
      signOut: jest.fn().mockResolvedValue({}),
      signInWithPassword: jest.fn().mockResolvedValue({ error: null }),
      signInWithOAuth: jest.fn().mockResolvedValue({ error: null }),
      resetPasswordForEmail: jest.fn().mockResolvedValue({ error: null }),
      signUp: jest.fn().mockResolvedValue({ error: null }),
      updateUser: jest.fn().mockResolvedValue({ error: null }),
    },
    channel: () => ({
      on: function () {
        return this;
      },
      subscribe: jest.fn().mockReturnValue({}),
    }),
    removeChannel: jest.fn(),
  }),
}));

jest.mock('../../components/MonacoDiffViewer', () => ({
  MonacoDiffViewer: () => <div data-testid="monaco-diff" />,
}));

function assertSequentialHeadings(container: HTMLElement) {
  const headings = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  expect(headings.length).toBeGreaterThan(0);
  const levels = headings.map((el) => Number(el.tagName.slice(1)));
  expect(levels[0]).toBe(1);
  for (let i = 1; i < levels.length; i += 1) {
    expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
  }
}

function assertSingleMainLandmark(container: HTMLElement) {
  const mains = container.querySelectorAll('main');
  expect(mains).toHaveLength(1);
  expect(mains[0]).toHaveAttribute('id', 'main-content');
  expect(mains[0]).toHaveAttribute('tabindex', '-1');
  expect(container.querySelectorAll('main main')).toHaveLength(0);
}

function assertSemanticTables(container: HTMLElement, expectedCount: number) {
  const tables = Array.from(container.querySelectorAll('table'));
  expect(tables).toHaveLength(expectedCount);
  for (const table of tables) {
    const caption = table.querySelector('caption');
    expect(caption).toBeInTheDocument();
    expect(caption?.textContent?.trim().length).toBeGreaterThan(0);

    const headers = Array.from(table.querySelectorAll('thead th'));
    expect(headers.length).toBeGreaterThan(0);
    for (const th of headers) {
      expect(th).toHaveAttribute('scope', 'col');
    }

    const scrollRegion = table.closest('[role="region"]');
    expect(scrollRegion).toBeInTheDocument();
    expect(scrollRegion).toHaveAttribute('tabindex', '0');
    expect(scrollRegion).toHaveAttribute('aria-label');
    expect(scrollRegion?.className).toContain('overflow-x-auto');
  }
}

describe('Shared accessibility primitives', () => {
  beforeEach(() => {
    mockPathname = '/';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({}),
    }) as jest.Mock;
  });

  it('renders SkipLink targeting #main-content with sr-only and focus styles', () => {
    render(<SkipLink />);
    const link = screen.getByRole('link', { name: 'Skip to main content' });
    expect(link).toHaveAttribute('href', '#main-content');
    expect(link.className).toContain('sr-only');
    expect(link.className).toContain('focus:not-sr-only');
  });

  it('renders StandaloneMain with id="main-content" and tabIndex=-1', () => {
    const { container } = render(
      <StandaloneMain>
        <h1>Auth</h1>
      </StandaloneMain>
    );
    assertSingleMainLandmark(container);
  });

  it('renders BreadcrumbNav with nav landmark, ordered list, and aria-current="page"', () => {
    render(
      <BreadcrumbNav
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Scans', href: '/#scans' },
          { label: '123456789012...' },
        ]}
      />
    );
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(nav.querySelector('ol')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Scans' })).toHaveAttribute('href', '/#scans');
    const current = screen.getByText('123456789012...');
    expect(current).toHaveAttribute('aria-current', 'page');
  });

  it('renders SemanticTable with caption, scope="col" headers, and focusable scroll region', () => {
    const { container } = render(
      <SemanticTable
        caption="Sample findings"
        columns={[
          { key: 'a', label: 'Finding' },
          { key: 'b', label: 'Severity' },
        ]}
      >
        <tr>
          <td>SQL Injection</td>
          <td>Critical</td>
        </tr>
      </SemanticTable>
    );
    assertSemanticTables(container, 1);
  });

  it('marks closed mobile sidebar drawer as aria-hidden and inert, and exposes it when opened', () => {
    const { container } = render(<Sidebar />);
    const drawer = container.querySelector('#app-sidebar');
    expect(drawer).toBeInTheDocument();
    expect(drawer).toHaveAttribute('aria-hidden', 'true');
    expect(drawer).toHaveAttribute('inert');

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(drawer).toHaveAttribute('aria-hidden', 'false');
    expect(drawer).not.toHaveAttribute('inert');
  });
});

describe('Route landmarks, heading hierarchy, and semantic tables', () => {
  beforeEach(() => {
    mockPathname = '/';
    mockParams = { scanId: '12345678-1234-1234-1234-1234567890ab' };
  });

  it('provides a single main landmark and visible h1 on /login', () => {
    mockPathname = '/login';
    const { container } = render(
      <AppShell>
        <LoginPage />
      </AppShell>
    );
    assertSingleMainLandmark(container);
    assertSequentialHeadings(container);
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in to Sentinel' })).toBeInTheDocument();
  });

  it('provides a single main landmark and visible h1 on /auth/update-password', () => {
    mockPathname = '/auth/update-password';
    const { container } = render(
      <AppShell>
        <UpdatePasswordPage />
      </AppShell>
    );
    assertSingleMainLandmark(container);
    assertSequentialHeadings(container);
    expect(screen.getByRole('heading', { level: 1, name: 'Update Password' })).toBeInTheDocument();
  });

  it('inherits single main landmark and exposes h1 on loading, not-found, and error states', () => {
    mockPathname = '/reports';
    const loadingView = render(
      <AppShell>
        <Loading />
      </AppShell>
    );
    assertSingleMainLandmark(loadingView.container);
    assertSequentialHeadings(loadingView.container);
    loadingView.unmount();

    const notFoundView = render(
      <AppShell>
        <NotFound />
      </AppShell>
    );
    assertSingleMainLandmark(notFoundView.container);
    assertSequentialHeadings(notFoundView.container);
    notFoundView.unmount();

    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const errorView = render(
      <AppShell>
        <ErrorPage error={new Error('boom')} reset={jest.fn()} />
      </AppShell>
    );
    assertSingleMainLandmark(errorView.container);
    assertSequentialHeadings(errorView.container);
    errorSpy.mockRestore();
  });

  it('renders Dashboard with single main, sequential headings, and 4 semantic tables', async () => {
    mockPathname = '/';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        recentScans: [{ id: '12345678-aaaa-bbbb-cccc-1234567890ab', status: 'COMPLETED', target: 'example.com' }],
        technologies: [{ id: 'tech-12345678', technology: 'Next.js', confidence: 98 }],
        findings: [{ id: 'find-12345678', title: 'XSS', severity: 'high', reasoning: 'Reflected' }],
        confirmedFindings: [
          {
            id: 'conf-12345678',
            severity: 'high',
            confirmed: true,
            candidate_findings: { title: 'XSS' },
          },
        ],
        counts: {
          activeScans: 0,
          criticalFindings: 1,
          pendingReviews: 0,
          verifiedIssues: 1,
          totalScans: 1,
          totalTechnologies: 1,
          totalFindings: 1,
        },
      }),
    }) as jest.Mock;

    const { container } = render(
      <AppShell>
        <Dashboard />
      </AppShell>
    );

    await waitFor(() => {
      expect(screen.getByText('example.com')).toBeInTheDocument();
    });

    assertSingleMainLandmark(container);
    assertSequentialHeadings(container);
    assertSemanticTables(container, 4);
  });

  it('renders GitHubScannerPage with single main, sequential headings, and semantic tables in both tabs', async () => {
    mockPathname = '/github-scanner';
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
            id: 'sec-12345678',
            scanId: 'scan-12345678',
            title: 'AWS Key',
            severity: 'critical',
            confidence: 99,
            reasoning: 'Verified',
            detector: 'AWS',
            fileLocation: '.env',
            commit: 'abcdef123456',
            author: 'dev',
            secretSnippet: 'AKIA...',
            verifiedLive: true,
            triageStatus: 'CONFIRMED',
            confirmed: true,
            isFalsePositive: false,
            repoTarget: 'https://github.com/org/repo',
            createdAt: new Date().toISOString(),
          },
        ],
        scans: [
          {
            id: 'scan-12345678',
            target: 'https://github.com/org/repo',
            status: 'COMPLETED',
            started_at: new Date().toISOString(),
            completed_at: new Date().toISOString(),
            duration: '12s',
            secretsCount: 1,
            verifiedCount: 1,
          },
        ],
      }),
    }) as jest.Mock;

    const { container } = render(
      <AppShell>
        <GitHubScannerPage />
      </AppShell>
    );

    await waitFor(() => {
      expect(screen.getByText('.env')).toBeInTheDocument();
    });

    assertSingleMainLandmark(container);
    assertSequentialHeadings(container);
    assertSemanticTables(container, 1);

    fireEvent.click(screen.getByRole('button', { name: /Repository Scan History/i }));
    await waitFor(() => {
      expect(screen.getByText('12s')).toBeInTheDocument();
    });

    assertSingleMainLandmark(container);
    assertSequentialHeadings(container);
    assertSemanticTables(container, 1);
  });

  it('renders ReportsListPage with single main and sequential headings', async () => {
    mockPathname = '/reports';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reports: [] }),
    }) as jest.Mock;

    const { container } = render(
      <AppShell>
        <ReportsListPage />
      </AppShell>
    );

    await waitFor(() => {
      expect(screen.getByText('No Reports Generated Yet')).toBeInTheDocument();
    });

    assertSingleMainLandmark(container);
    assertSequentialHeadings(container);
  });

  it('renders ReportPage with single main, sequential headings, and semantic False Positives table', async () => {
    mockPathname = '/reports/12345678-1234-1234-1234-1234567890ab';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        meta: {
          reportId: 'rep-1',
          scanId: '12345678-1234-1234-1234-1234567890ab',
          target: 'example.com',
          baseUrl: 'https://example.com',
          status: 'COMPLETED',
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          generatedAt: new Date().toISOString(),
        },
        summary: {
          title: 'Audit Report',
          executiveSummary: 'All clear.',
          urlsMapped: 5,
          technologiesFound: 2,
          candidateFindingsCount: 2,
          confirmedVulnerabilitiesCount: 0,
          falsePositivesCount: 1,
          severityBreakdown: { critical: 0, high: 0, medium: 0, low: 0 },
        },
        technologies: [{ id: 't1', technology: 'Next.js', confidence: 99 }],
        verifiedFindings: [],
        falsePositives: [
          {
            id: 'fp-1',
            severity: 'low',
            confirmed: false,
            created_at: new Date().toISOString(),
            candidate_findings: {
              id: 'cf-1',
              title: 'Benign Header Notice',
              reasoning: 'Not exploitable',
              confidence: 20,
            },
          },
        ],
        patches: [],
      }),
    }) as jest.Mock;

    const { container } = render(
      <AppShell>
        <ReportPage />
      </AppShell>
    );

    await waitFor(() => {
      expect(screen.getByText('Benign Header Notice')).toBeInTheDocument();
    });

    assertSingleMainLandmark(container);
    assertSequentialHeadings(container);
    assertSemanticTables(container, 1);
  });

  it('renders ScanConsolePage with single main, BreadcrumbNav, and sequential headings', async () => {
    mockPathname = '/scans/12345678-1234-1234-1234-1234567890ab';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        scan: {
          id: '12345678-1234-1234-1234-1234567890ab',
          status: 'COMPLETED',
          target: 'example.com',
          base_url: 'https://example.com',
          target_type: 'web',
          started_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
        },
        events: [],
        discovered_urls: [],
        discovered_technologies: [],
        candidate_findings: [],
        confirmed_findings: [],
      }),
    }) as jest.Mock;

    const { container } = render(
      <AppShell>
        <ScanConsolePage />
      </AppShell>
    );

    await waitFor(() => {
      expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    });

    assertSingleMainLandmark(container);
    assertSequentialHeadings(container);
    const breadcrumbNav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumbNav.querySelector('ol')).toBeInTheDocument();
    expect(breadcrumbNav.querySelector('[aria-current="page"]')).toHaveTextContent('12345678-123...');
  });
});
