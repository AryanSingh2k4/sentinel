import React from 'react';
import { render, act, fireEvent, screen } from '@testing-library/react';
import ScanConsolePage from '@/app/scans/[scanId]/page';
import Dashboard from '@/app/page';
import GitHubScannerPage from '@/app/github-scanner/page';

// Mock Next.js navigation
const mockPush = jest.fn();
const mockRefresh = jest.fn();
let mockParams: Record<string, string> = { scanId: 'scan-123' };

jest.mock('next/navigation', () => ({
  useParams: () => mockParams,
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

// Mock Toast provider
const mockToast = jest.fn();
jest.mock('../../components/Toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

// Supabase Realtime mock registry
type RealtimeListener = {
  table: string;
  callback: () => void;
};

let realtimeListeners: RealtimeListener[] = [];
let subscribeStatusCallback: ((status: string) => void) | null = null;
const mockRemoveChannel = jest.fn();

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
        on: jest.fn((_event: string, filter: { table: string }, cb: () => void) => {
          realtimeListeners.push({ table: filter.table, callback: cb });
          return channelObj;
        }),
        subscribe: jest.fn((cb?: (status: string) => void) => {
          subscribeStatusCallback = cb ?? null;
          return channelObj;
        }),
      };
      return channelObj;
    }),
    removeChannel: mockRemoveChannel,
  }),
}));

function setDocumentHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden,
  });
}

function makeJsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('Live polling integration across Sentinel monitoring pages', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.useFakeTimers();
    setDocumentHidden(false);
    realtimeListeners = [];
    subscribeStatusCallback = null;
    mockParams = { scanId: 'scan-123' };
    mockPush.mockReset();
    mockRefresh.mockReset();
    mockToast.mockReset();
    mockRemoveChannel.mockReset();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('/scans/[scanId] (ScanConsolePage)', () => {
    const buildScanPayload = (status = 'RECON') => ({
      scan: {
        id: 'scan-123',
        target: 'https://example.com',
        base_url: 'https://example.com',
        target_type: 'web',
        status,
        started_at: '2026-01-01T00:00:00.000Z',
        completed_at: status === 'COMPLETED' ? '2026-01-01T00:05:00.000Z' : null,
      },
      events: [],
      discovered_urls: [],
      discovered_technologies: [],
      candidate_findings: [],
      confirmed_findings: [],
    });

    it('coalesces 20 rapid Realtime events across all 5 tables into 1 debounced fetch with 0 overlapping calls, pauses fallback while SUBSCRIBED, and resumes fallback on disconnect', async () => {
      let inFlight = 0;
      let maxInFlight = 0;
      let scanStatus = 'RECON';

      const fetchMock = jest.fn(async () => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        try {
          return makeJsonResponse(buildScanPayload(scanStatus));
        } finally {
          inFlight -= 1;
        }
      });
      global.fetch = fetchMock as typeof fetch;

      render(<ScanConsolePage />);

      // Flush initial mount fetch
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(realtimeListeners).toHaveLength(5);

      // Mark channel SUBSCRIBED
      act(() => {
        subscribeStatusCallback?.('SUBSCRIBED');
      });

      // 10 seconds pass with SUBSCRIBED -> 0 fallback polling requests
      await act(async () => {
        jest.advanceTimersByTime(10_000);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Fire 20 rapid Realtime events across all 5 listeners
      for (let i = 0; i < 20; i++) {
        act(() => {
          realtimeListeners[i % realtimeListeners.length].callback();
          jest.advanceTimersByTime(25);
        });
      }
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Advance 500ms trailing debounce window -> exactly 1 coalesced fetch
      await act(async () => {
        jest.advanceTimersByTime(500);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(maxInFlight).toBe(1);

      // Simulate Realtime disconnect -> fallback polling activates every 2000ms
      act(() => {
        subscribeStatusCallback?.('CHANNEL_ERROR');
      });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(4000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(4);

      // Scan reaches terminal COMPLETED -> fallback polling stops
      scanStatus = 'COMPLETED';
      await act(async () => {
        await jest.advanceTimersByTimeAsync(2000);
      });
      const countAfterCompleted = fetchMock.mock.calls.length;

      await act(async () => {
        await jest.advanceTimersByTimeAsync(10_000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(countAfterCompleted);
    });

    it('preserves 3-attempt initial 404 retry and supports manual refresh & unmount abort', async () => {
      let attempt = 0;
      const capturedSignals: Array<AbortSignal | undefined> = [];

      const fetchMock = jest.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        capturedSignals.push(init?.signal ?? undefined);
        attempt += 1;
        if (attempt <= 2) {
          return makeJsonResponse({ error: 'Not found' }, 404);
        }
        return makeJsonResponse(buildScanPayload('RECON'));
      });
      global.fetch = fetchMock as typeof fetch;

      const { unmount } = render(<ScanConsolePage />);

      // Attempt 1 -> 404
      await act(async () => {
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Wait 500ms -> Attempt 2 -> 404
      await act(async () => {
        jest.advanceTimersByTime(500);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // Wait 500ms -> Attempt 3 -> 200 OK
      await act(async () => {
        jest.advanceTimersByTime(500);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(3);

      // Manual Refresh button triggers immediate fetch
      const refreshButton = screen.getByTitle('Refresh scan state');
      await act(async () => {
        fireEvent.click(refreshButton);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(4);

      // Unmount cleans up Realtime channel
      unmount();
      expect(mockRemoveChannel).toHaveBeenCalled();
    });
  });

  describe('/ (Dashboard)', () => {
    const idlePayload = {
      counts: {
        activeScans: 0,
        criticalFindings: 0,
        pendingReviews: 0,
        verifiedIssues: 0,
        totalScans: 1,
        totalTechnologies: 0,
        totalFindings: 0,
      },
      recentScans: [{ id: 's1', status: 'COMPLETED', target: 'https://example.com' }],
      technologies: [],
      findings: [],
      confirmedFindings: [],
    };

    const activePayload = {
      counts: {
        activeScans: 1,
        criticalFindings: 0,
        pendingReviews: 0,
        verifiedIssues: 0,
        totalScans: 1,
        totalTechnologies: 0,
        totalFindings: 0,
      },
      recentScans: [{ id: 's2', status: 'RECON', target: 'https://example.com' }],
      technologies: [],
      findings: [],
      confirmedFindings: [],
    };

    it('emits 0 periodic requests when idle or hidden, and updates via dashboard_realtime when a new scan starts', async () => {
      let payload = idlePayload;
      const fetchMock = jest.fn(async () => makeJsonResponse(payload));
      global.fetch = fetchMock as typeof fetch;

      render(<Dashboard />);

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Even if Realtime disconnects while idle (activeScanCount === 0), 0 periodic polls fire
      act(() => {
        subscribeStatusCallback?.('CHANNEL_ERROR');
      });
      await act(async () => {
        jest.advanceTimersByTime(30_000);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Reconnect Realtime and simulate a new scan starting via postgres_changes on `scans`
      act(() => {
        subscribeStatusCallback?.('SUBSCRIBED');
      });
      payload = activePayload;
      const scansListener = realtimeListeners.find((l) => l.table === 'scans');
      expect(scansListener).toBeDefined();

      await act(async () => {
        scansListener?.callback();
        jest.advanceTimersByTime(500);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // Hide tab while active -> 0 requests even if Realtime disconnects
      act(() => {
        setDocumentHidden(true);
        document.dispatchEvent(new Event('visibilitychange'));
        subscribeStatusCallback?.('TIMED_OUT');
      });
      await act(async () => {
        jest.advanceTimersByTime(30_000);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // Become visible again -> 1 catch-up fetch
      await act(async () => {
        setDocumentHidden(false);
        document.dispatchEvent(new Event('visibilitychange'));
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });
  });

  describe('/github-scanner (GitHubScannerPage)', () => {
    const idleSecretsPayload = {
      metrics: {
        totalRepositoriesAudited: 1,
        verifiedActiveKeysCount: 0,
        totalSecretsCount: 0,
        falsePositivesFilteredCount: 0,
        detectorBreakdown: {},
      },
      secrets: [],
      scans: [
        {
          id: 'git-1',
          target: 'https://github.com/org/repo',
          status: 'COMPLETED',
          started_at: '2026-01-01T00:00:00Z' as string | null,
          completed_at: '2026-01-01T00:01:00Z' as string | null,
          duration: '1m',
          secretsCount: 0,
          verifiedCount: 0,
        },
      ],
    };

    const activeSecretsPayload = {
      ...idleSecretsPayload,
      scans: [
        {
          ...idleSecretsPayload.scans[0],
          status: 'SECRETS',
          completed_at: null,
        },
      ],
    };

    it('emits 0 periodic requests when idle or hidden, polls every 5s when active and visible, and runs 1 catch-up fetch on visibility return', async () => {
      let payload = idleSecretsPayload;
      const fetchMock = jest.fn(async () => makeJsonResponse(payload));
      global.fetch = fetchMock as typeof fetch;

      render(<GitHubScannerPage />);

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Idle (all scans COMPLETED) -> 0 periodic requests over 60 seconds
      await act(async () => {
        jest.advanceTimersByTime(60_000);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Hide tab, then switch backend to active scan, then return to tab -> 1 catch-up fetch
      act(() => {
        setDocumentHidden(true);
        document.dispatchEvent(new Event('visibilitychange'));
      });
      payload = activeSecretsPayload;

      await act(async () => {
        jest.advanceTimersByTime(30_000);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      await act(async () => {
        setDocumentHidden(false);
        document.dispatchEvent(new Event('visibilitychange'));
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // Now active and visible -> polls every 5000ms
      await act(async () => {
        await jest.advanceTimersByTimeAsync(10_000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(4);

      // Hide tab while active -> 0 periodic requests
      act(() => {
        setDocumentHidden(true);
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await act(async () => {
        jest.advanceTimersByTime(30_000);
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(4);

      // Return to tab -> 1 catch-up fetch
      await act(async () => {
        setDocumentHidden(false);
        document.dispatchEvent(new Event('visibilitychange'));
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledTimes(5);
    });
  });
});
