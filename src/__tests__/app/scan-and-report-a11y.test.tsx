import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LiveAnnouncerProvider } from '@/components/LiveAnnouncer';
import { ToastProvider } from '@/components/Toast';
import ScanConsolePage from '@/app/scans/[scanId]/page';
import ReportPage from '@/app/reports/[scanId]/page';

jest.mock('next/navigation', () => ({
  useParams: () => ({ scanId: 'scan-123' }),
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));

jest.mock('../../lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: { email: 'ops@sentinel.dev' } } }),
      signOut: jest.fn().mockResolvedValue({}),
    },
    channel: () => {
      const ch = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn().mockReturnThis(),
      };
      return ch;
    },
    removeChannel: jest.fn(),
  }),
}));

jest.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'light' }),
}));

jest.mock('@monaco-editor/react', () => ({
  DiffEditor: () => <div data-testid="mock-diff-editor" />,
}));

describe('ScanConsolePage & ReportPage live announcements and terminal log region', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('exposes role=log on terminal, announces pipeline phase transitions, and announces log copy', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    const basePayload = {
      scan: {
        id: 'scan-123',
        target: 'https://example.com',
        base_url: 'https://example.com',
        target_type: 'web',
        status: 'RECON',
        started_at: new Date().toISOString(),
        completed_at: null,
      },
      events: [
        {
          id: 'evt-1',
          scan_id: 'scan-123',
          event_type: 'RECON_STARTED',
          payload: { target: 'https://example.com' },
          created_at: new Date().toISOString(),
        },
      ],
      discovered_urls: [],
      discovered_technologies: [],
      candidate_findings: [],
      confirmed_findings: [],
    };

    let fetchCount = 0;
    global.fetch = jest.fn().mockImplementation(async () => {
      fetchCount += 1;
      const status = fetchCount === 1 ? 'RECON' : 'ATTACK';
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ...basePayload,
          scan: { ...basePayload.scan, status },
        }),
      };
    }) as unknown as typeof fetch;

    render(
      <LiveAnnouncerProvider>
        <ToastProvider>
          <ScanConsolePage />
        </ToastProvider>
      </LiveAnnouncerProvider>
    );

    const logRegion = await screen.findByRole('log', { name: 'Console log stream' });
    expect(logRegion).toHaveAttribute('aria-live', 'polite');
    expect(logRegion).toHaveAttribute('aria-relevant', 'additions');

    // Trigger refresh to advance phase from RECON -> ATTACK
    fireEvent.click(screen.getByTitle('Refresh scan state'));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Scan phase changed to Attack Engine');
    });

    // Copy logs announces politely without moving focus
    const copyButton = screen.getByRole('button', { name: /copy logs to clipboard/i });
    copyButton.focus();
    fireEvent.click(copyButton);

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Console logs copied to clipboard');
    });
    expect(copyButton).toHaveFocus();
  });

  it('announces politely when copying a cURL PoC on ReportPage without moving focus', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        meta: {
          reportId: 'rep-1',
          scanId: 'scan-123',
          target: 'https://example.com',
          baseUrl: 'https://example.com',
          status: 'COMPLETED',
          startedAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          generatedAt: new Date().toISOString(),
        },
        summary: {
          title: 'Security Audit',
          executiveSummary: 'Summary text',
          urlsMapped: 1,
          technologiesFound: 1,
          candidateFindingsCount: 1,
          confirmedVulnerabilitiesCount: 1,
          falsePositivesCount: 0,
          severityBreakdown: { critical: 1, high: 0, medium: 0, low: 0 },
        },
        technologies: [],
        verifiedFindings: [
          {
            id: 'finding-1',
            severity: 'critical',
            confirmed: true,
            created_at: new Date().toISOString(),
            candidate_findings: {
              id: 'cand-1',
              title: 'Reflected XSS',
              reasoning: 'cURL PoC:\ncurl -i https://example.com/?q=test',
              confidence: 95,
            },
          },
        ],
        falsePositives: [],
        patches: [],
      }),
    }) as unknown as typeof fetch;

    render(
      <LiveAnnouncerProvider>
        <ToastProvider>
          <ReportPage />
        </ToastProvider>
      </LiveAnnouncerProvider>
    );

    const copyCurlBtn = await screen.findByRole('button', { name: /copy curl poc/i });
    copyCurlBtn.focus();
    fireEvent.click(copyCurlBtn);

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'cURL proof of concept copied to clipboard'
      );
    });
    expect(writeText).toHaveBeenCalledWith('curl -i https://example.com/?q=test');
    expect(copyCurlBtn).toHaveFocus();
  });
});
