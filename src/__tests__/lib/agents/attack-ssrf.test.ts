/**
 * @jest-environment node
 */
import http from 'http';
import dns from 'dns';

const mockEventsInsert = jest.fn(async (_payload?: unknown) => ({ error: null }));

jest.mock('../../../lib/agents/base', () => {
  const supabaseAdmin = {
    from: jest.fn((table: string) => {
      if (table === 'discovered_urls') {
        return {
          select: () => ({
            eq: async () => ({ data: [] }),
          }),
        };
      }
      if (table === 'scans') {
        return {
          update: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      if (table === 'events') {
        return {
          insert: (payload: unknown) => mockEventsInsert(payload),
        };
      }
      return {
        insert: async () => ({ error: null }),
      };
    }),
  };

  class BaseAgent {
    protected context: { scanId: string; target: string };
    constructor(context: { scanId: string; target: string }) {
      this.context = context;
    }
    protected async logEvent(eventType: string, payload: unknown) {
      await mockEventsInsert({ scan_id: this.context.scanId, event_type: eventType, payload });
    }
  }

  return { BaseAgent, supabaseAdmin };
});

jest.mock('../../../lib/tools/nuclei', () => ({
  runNuclei: jest.fn(async () => {}),
}));

jest.mock('../../../lib/tools/trufflehog', () => ({
  runTruffleHogFilesystem: jest.fn(async () => {}),
}));

import { AttackAgent } from '@/lib/agents/attack';

function startServer(
  handler: http.RequestListener
): Promise<{ server: http.Server; port: number }> {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: typeof addr === 'object' && addr ? addr.port : 0 });
    });
  });
}

describe('AttackAgent SSRF Regression Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.ALLOW_PRIVATE_SCAN_TARGETS;
    delete process.env.ALLOWED_SCAN_CIDRS;
  });

  it('makes zero requests to a loopback canary server when given a loopback target', async () => {
    const canaryHits: Array<{ method: string; url: string }> = [];
    const canary = await startServer((req, res) => {
      canaryHits.push({ method: req.method || 'GET', url: req.url || '/' });
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(
        `<html><script src="http://127.0.0.1:${canary.port}/internal-canary.js"></script></html>`
      );
    });

    try {
      const agent = new AttackAgent({
        scanId: 'ssrf-verify-001',
        target: `http://127.0.0.1:${canary.port}/`,
      });
      const result = await agent.execute();

      expect(result.success).toBe(false);
      expect(canaryHits).toHaveLength(0);
    } finally {
      await new Promise<void>((resolve) => canary.server.close(() => resolve()));
    }
  });

  it('blocks second-order SSRF from <script src> pointing to 127.0.0.1 and logs URL_BLOCKED', async () => {
    const canaryHits: Array<{ method: string; url: string }> = [];
    const canary = await startServer((req, res) => {
      canaryHits.push({ method: req.method || 'GET', url: req.url || '/' });
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end('console.log("internal");');
    });

    const lookupSpy = jest
      .spyOn(dns.promises, 'lookup')
      .mockResolvedValue([{ address: '93.184.216.34', family: 4 }] as any);

    const originalFetch = global.fetch;
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const urlStr = String(input);
      if (urlStr === 'https://public-site.example.com/') {
        return new Response(
          `<html><script src="http://127.0.0.1:${canary.port}/internal-canary.js"></script></html>`,
          { status: 200, headers: { 'Content-Type': 'text/html' } }
        );
      }
      return new Response('', { status: 404 });
    }) as unknown as typeof fetch;

    try {
      const agent = new AttackAgent({
        scanId: 'ssrf-verify-002',
        target: 'https://public-site.example.com/',
      });
      const result = await agent.execute();

      expect(result.success).toBe(true);
      expect(canaryHits).toHaveLength(0);

      const blockedEvents = mockEventsInsert.mock.calls
        .map((call) => call[0] as { event_type?: string; payload?: { source?: string; url?: string } })
        .filter((evt) => evt.event_type === 'URL_BLOCKED' && evt.payload?.source === 'script_src');

      expect(blockedEvents.length).toBeGreaterThanOrEqual(1);
      expect(blockedEvents[0].payload?.url).toContain(`127.0.0.1:${canary.port}/internal-canary.js`);
    } finally {
      global.fetch = originalFetch;
      lookupSpy.mockRestore();
      await new Promise<void>((resolve) => canary.server.close(() => resolve()));
    }
  });
});
