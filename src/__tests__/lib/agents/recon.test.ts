/** @jest-environment node */

import { HttpxResult } from '@/lib/tools/httpx';

const mockFrom = jest.fn();
const mockRunKatana = jest.fn();
const mockRunHttpx = jest.fn();

jest.mock('../../../lib/agents/base', () => {
  class MockBaseAgent {
    protected context: { scanId: string; target: string };
    constructor(context: { scanId: string; target: string }) {
      this.context = context;
    }
    protected async logEvent(eventType: string, payload: unknown) {
      await mockFrom('events').insert({
        scan_id: this.context.scanId,
        event_type: eventType,
        payload,
      });
    }
  }
  return {
    BaseAgent: MockBaseAgent,
    supabaseAdmin: {
      from: (...args: unknown[]) => mockFrom(...args),
    },
  };
});

jest.mock('../../../lib/tools/katana', () => ({
  runKatana: (...args: unknown[]) => mockRunKatana(...args),
}));

jest.mock('../../../lib/tools/httpx', () => ({
  runHttpx: (...args: unknown[]) => mockRunHttpx(...args),
}));

import { ReconAgent, RECON_INSERT_BATCH_SIZE, batchInsert } from '../../../lib/agents/recon';

interface RecordedOperation {
  table: string;
  action: 'insert' | 'update';
  payload: unknown;
}

describe('ReconAgent', () => {
  let operations: RecordedOperation[];
  let urlInsertBatches: unknown[][];
  let techInsertBatches: unknown[][];
  let eventLog: Array<{ event_type: string; payload: unknown }>;

  beforeEach(() => {
    jest.clearAllMocks();
    operations = [];
    urlInsertBatches = [];
    techInsertBatches = [];
    eventLog = [];

    mockFrom.mockImplementation((table: string) => {
      if (table === 'discovered_urls') {
        return {
          insert: jest.fn(async (payload: unknown) => {
            const batch = Array.isArray(payload) ? payload : [payload];
            urlInsertBatches.push(batch);
            operations.push({ table, action: 'insert', payload: batch });
            return { data: null, error: null };
          }),
        };
      }
      if (table === 'discovered_technologies') {
        return {
          insert: jest.fn(async (payload: unknown) => {
            const batch = Array.isArray(payload) ? payload : [payload];
            techInsertBatches.push(batch);
            operations.push({ table, action: 'insert', payload: batch });
            return { data: null, error: null };
          }),
        };
      }
      if (table === 'events') {
        return {
          insert: jest.fn(async (payload: { event_type: string; payload: unknown }) => {
            eventLog.push(payload);
            operations.push({ table, action: 'insert', payload });
            return { data: null, error: null };
          }),
        };
      }
      if (table === 'scans') {
        return {
          update: jest.fn((payload: unknown) => ({
            eq: jest.fn(async () => {
              operations.push({ table, action: 'update', payload });
              return { data: null, error: null };
            }),
          })),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    });
  });

  describe('batchInsert', () => {
    it('skips calling supabaseAdmin.from().insert() when rows array is empty (0 rows)', async () => {
      await batchInsert('discovered_urls', []);
      await batchInsert('discovered_technologies', []);

      expect(mockFrom).not.toHaveBeenCalled();
      expect(urlInsertBatches).toHaveLength(0);
      expect(techInsertBatches).toHaveLength(0);
    });

    it('inserts 1 row in a single batch call', async () => {
      await batchInsert('discovered_urls', [
        { scan_id: 'scan-1', url: 'https://example.com', discovered_by: 'katana' },
      ]);

      expect(urlInsertBatches).toHaveLength(1);
      expect(urlInsertBatches[0]).toEqual([
        { scan_id: 'scan-1', url: 'https://example.com', discovered_by: 'katana' },
      ]);
    });

    it('splits 1,200 rows into 3 chunks of 500, 500, and 200', async () => {
      const rows = Array.from({ length: 1200 }, (_, i) => ({
        scan_id: 'scan-1200',
        url: `https://example.com/item-${i}`,
        discovered_by: 'katana',
      }));

      await batchInsert('discovered_urls', rows);

      expect(urlInsertBatches).toHaveLength(3);
      expect(urlInsertBatches.map((b) => b.length)).toEqual([500, 500, 200]);
      expect(urlInsertBatches.flat()).toEqual(rows);
    });
  });

  describe('execute', () => {
    it('handles 0 crawled URLs and 0 live hosts by inserting only the seed target and skipping empty httpx/tech inserts', async () => {
      mockRunKatana.mockImplementation(async () => {});
      mockRunHttpx.mockImplementation(async () => {});

      const agent = new ReconAgent({ scanId: 'scan-empty', target: 'https://example.com' });
      const result = await agent.execute();

      expect(result).toEqual({ success: true, nextStep: 'ATTACK' });
      expect(urlInsertBatches).toHaveLength(1);
      expect(urlInsertBatches[0]).toEqual([
        { scan_id: 'scan-empty', url: 'https://example.com', discovered_by: 'katana' },
      ]);
      expect(techInsertBatches).toHaveLength(0);
      expect(eventLog.map((e) => e.event_type)).toEqual([
        'RECON_STARTED',
        'KATANA_RUNNING',
        'KATANA_FINISHED',
        'HTTPX_RUNNING',
        'HTTPX_FINISHED',
      ]);
    });

    it('preserves exact row payloads for 1 URL including status_code fallback and technology confidence', async () => {
      mockRunKatana.mockImplementation(async () => {});
      mockRunHttpx.mockImplementation(async (urls: string[], onResult: (r: HttpxResult) => void) => {
        expect(urls).toEqual(['https://example.com']);
        await onResult({
          url: 'https://example.com',
          status_code: 0,
          tech: ['Nginx', 'Next.js'],
        });
      });

      const agent = new ReconAgent({ scanId: 'scan-one', target: 'https://example.com' });
      const result = await agent.execute();

      expect(result).toEqual({ success: true, nextStep: 'ATTACK' });
      expect(urlInsertBatches).toHaveLength(2);
      expect(urlInsertBatches[0]).toEqual([
        { scan_id: 'scan-one', url: 'https://example.com', discovered_by: 'katana' },
      ]);
      expect(urlInsertBatches[1]).toEqual([
        {
          scan_id: 'scan-one',
          url: 'https://example.com',
          status_code: null,
          discovered_by: 'httpx',
        },
      ]);
      expect(techInsertBatches).toHaveLength(1);
      expect(techInsertBatches[0]).toEqual([
        { scan_id: 'scan-one', technology: 'Nginx', confidence: 100 },
        { scan_id: 'scan-one', technology: 'Next.js', confidence: 100 },
      ]);
    });

    it('skips discovered_technologies insert when live hosts have no detected technologies', async () => {
      mockRunKatana.mockImplementation(async () => {});
      mockRunHttpx.mockImplementation(async (_urls: string[], onResult: (r: HttpxResult) => void) => {
        await onResult({ url: 'https://example.com', status_code: 200, tech: [] });
        await onResult({ url: 'https://example.com/about', status_code: 404 });
      });

      const agent = new ReconAgent({ scanId: 'scan-no-tech', target: 'https://example.com' });
      const result = await agent.execute();

      expect(result).toEqual({ success: true, nextStep: 'ATTACK' });
      expect(urlInsertBatches).toHaveLength(2);
      expect(urlInsertBatches[1]).toEqual([
        { scan_id: 'scan-no-tech', url: 'https://example.com', status_code: 200, discovered_by: 'httpx' },
        { scan_id: 'scan-no-tech', url: 'https://example.com/about', status_code: 404, discovered_by: 'httpx' },
      ]);
      expect(techInsertBatches).toHaveLength(0);
    });

    it('chunks 1,200 URLs into O(N / 500) inserts before HTTPX_FINISHED and prevents O(N) regression', async () => {
      const totalUrls = 1200;
      mockRunKatana.mockImplementation(
        async (_target: string, onResult: (r: { url: string }) => Promise<void>) => {
          for (let i = 0; i < totalUrls - 1; i++) {
            await onResult({ url: `https://example.com/page-${i}` });
          }
        }
      );

      mockRunHttpx.mockImplementation(async (urls: string[], onResult: (r: HttpxResult) => void) => {
        for (const url of urls) {
          await onResult({
            url,
            status_code: 200,
            tech: ['Cloudflare', 'React'],
          });
        }
      });

      const agent = new ReconAgent({ scanId: 'scan-1200', target: 'https://example.com' });
      const result = await agent.execute();

      expect(result).toEqual({ success: true, nextStep: 'ATTACK' });

      const expectedUrlChunksPerPhase = Math.ceil(totalUrls / RECON_INSERT_BATCH_SIZE); // 3
      const expectedTechChunks = Math.ceil((totalUrls * 2) / RECON_INSERT_BATCH_SIZE); // 5

      // 3 chunks for katana + 3 chunks for httpx = 6 discovered_urls insert calls
      expect(urlInsertBatches).toHaveLength(expectedUrlChunksPerPhase * 2);
      expect(urlInsertBatches.map((b) => b.length)).toEqual([500, 500, 200, 500, 500, 200]);

      // 2,400 tech rows -> 5 chunks [500, 500, 500, 500, 400]
      expect(techInsertBatches).toHaveLength(expectedTechChunks);
      expect(techInsertBatches.map((b) => b.length)).toEqual([500, 500, 500, 500, 400]);

      // Regression guard: total DB insert calls must stay O(N / batchSize), never O(N)
      const totalInsertCalls = urlInsertBatches.length + techInsertBatches.length;
      expect(totalInsertCalls).toBe(11);
      expect(totalInsertCalls).toBeLessThan(totalUrls / 50);

      // Verify all httpx URL and tech inserts occur strictly before HTTPX_FINISHED event
      const httpxFinishedIdx = operations.findIndex(
        (op) =>
          op.table === 'events' &&
          (op.payload as { event_type?: string }).event_type === 'HTTPX_FINISHED'
      );
      const lastDataInsertIdx = operations.reduce(
        (lastIdx, op, idx) =>
          op.table === 'discovered_urls' || op.table === 'discovered_technologies' ? idx : lastIdx,
        -1
      );
      expect(httpxFinishedIdx).toBeGreaterThan(-1);
      expect(lastDataInsertIdx).toBeLessThan(httpxFinishedIdx);
    });
  });
});
