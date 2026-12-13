/** @jest-environment node */

const mockCreateClient = jest.fn();
const mockWebQueueAdd = jest.fn();
const mockGitQueueAdd = jest.fn();

jest.mock('../../../lib/supabase/server', () => ({
  createClient: (...args: unknown[]) => mockCreateClient(...args),
}));

jest.mock('../../../lib/queue/bull', () => ({
  scanQueue: { add: jest.fn() },
  webQueue: { add: (...args: unknown[]) => mockWebQueueAdd(...args) },
  gitQueue: { add: (...args: unknown[]) => mockGitQueueAdd(...args) },
}));

import { GET as getDashboard } from '@/app/api/dashboard/route';
import { GET as getDashboardSummary } from '@/app/api/dashboard/summary/route';
import { GET as getReports } from '@/app/api/reports/route';
import { GET as getReportDetail } from '@/app/api/reports/[scanId]/route';
import { GET as getSecrets } from '@/app/api/secrets/route';
import { POST as createScan } from '@/app/api/scans/route';
import {
  GET as getScanDetail,
  PATCH as patchScanDetail,
  POST as postScanDetail,
} from '@/app/api/scans/[scanId]/route';

function makeUnauthenticatedClient() {
  return {
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: null }, error: null }),
    },
    from: jest.fn(() => {
      throw new Error('Database must not be queried for unauthenticated requests');
    }),
  };
}

describe('API route authentication & tenant isolation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('rejects unauthenticated requests with HTTP 401', () => {
    beforeEach(() => {
      mockCreateClient.mockResolvedValue(makeUnauthenticatedClient());
    });

    it('GET /api/dashboard returns 401', async () => {
      const res = await getDashboard();
      expect(res.status).toBe(401);
    });

    it('GET /api/dashboard/summary returns 401', async () => {
      const res = await getDashboardSummary();
      expect(res.status).toBe(401);
    });

    it('GET /api/reports returns 401', async () => {
      const res = await getReports();
      expect(res.status).toBe(401);
    });

    it('GET /api/reports/[scanId] returns 401', async () => {
      const req = new Request('http://localhost/api/reports/scan-a');
      const res = await getReportDetail(req, { params: Promise.resolve({ scanId: 'scan-a' }) });
      expect(res.status).toBe(401);
    });

    it('GET /api/secrets returns 401', async () => {
      const res = await getSecrets();
      expect(res.status).toBe(401);
    });

    it('POST /api/scans returns 401', async () => {
      const req = new Request('http://localhost/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'https://example.com' }),
      });
      const res = await createScan(req);
      expect(res.status).toBe(401);
    });

    it('GET /api/scans/[scanId] returns 401', async () => {
      const req = new Request('http://localhost/api/scans/scan-a');
      const res = await getScanDetail(req, { params: Promise.resolve({ scanId: 'scan-a' }) });
      expect(res.status).toBe(401);
    });

    it('PATCH /api/scans/[scanId] returns 401', async () => {
      const req = new Request('http://localhost/api/scans/scan-a', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const res = await patchScanDetail(req, { params: Promise.resolve({ scanId: 'scan-a' }) });
      expect(res.status).toBe(401);
    });

    it('POST /api/scans/[scanId] returns 401', async () => {
      const req = new Request('http://localhost/api/scans/scan-a', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const res = await postScanDetail(req, { params: Promise.resolve({ scanId: 'scan-a' }) });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/scans operator scoping', () => {
    it('returns 403 when authenticated user has no operator record', async () => {
      const fromMock = jest.fn((table: string) => {
        if (table === 'operators') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table query: ${table}`);
      });

      mockCreateClient.mockResolvedValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: 'auth-user-no-op' } },
            error: null,
          }),
        },
        from: fromMock,
      });

      const req = new Request('http://localhost/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'https://example.com' }),
      });
      const res = await createScan(req);
      expect(res.status).toBe(403);
      expect(fromMock).toHaveBeenCalledWith('operators');
      expect(fromMock).not.toHaveBeenCalledWith('targets');
    });

    it('scopes target lookup and insert to authenticated operator_id', async () => {
      const targetEqCalls: Array<[string, unknown]> = [];
      let insertedTargetPayload: Record<string, unknown> | null = null;
      let insertedScanPayload: Record<string, unknown> | null = null;

      const fromMock = jest.fn((table: string) => {
        if (table === 'operators') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: jest.fn().mockResolvedValue({ data: { id: 'op-b' }, error: null }),
              }),
            }),
          };
        }
        if (table === 'targets') {
          return {
            select: () => {
              const chain = {
                eq: (col: string, val: unknown) => {
                  targetEqCalls.push([col, val]);
                  return chain;
                },
                limit: () => ({
                  maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
                }),
              };
              return chain;
            },
            insert: (payload: Record<string, unknown>) => {
              insertedTargetPayload = payload;
              return {
                select: () => ({
                  single: jest.fn().mockResolvedValue({
                    data: { id: 'target-b', ...payload },
                    error: null,
                  }),
                }),
              };
            },
          };
        }
        if (table === 'scans') {
          return {
            insert: (payload: Record<string, unknown>) => {
              insertedScanPayload = payload;
              return {
                select: () => ({
                  single: jest.fn().mockResolvedValue({
                    data: { id: 'scan-b', ...payload },
                    error: null,
                  }),
                }),
              };
            },
          };
        }
        throw new Error(`Unexpected table: ${table}`);
      });

      mockCreateClient.mockResolvedValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: 'auth-user-b' } },
            error: null,
          }),
        },
        from: fromMock,
      });

      const req = new Request('http://localhost/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'https://shared-domain.example' }),
      });
      const res = await createScan(req);
      expect(res.status).toBe(200);
      expect(targetEqCalls).toContainEqual(['operator_id', 'op-b']);
      expect(insertedTargetPayload).toMatchObject({
        operator_id: 'op-b',
        domain: 'https://shared-domain.example',
      });
      expect(insertedScanPayload).toMatchObject({ target_id: 'target-b' });
      expect(mockWebQueueAdd).toHaveBeenCalledTimes(1);
    });
  });

  describe('PATCH /api/scans/[scanId] ownership enforcement', () => {
    it('returns 404 without inserting SCAN_CANCELLED event when RLS update affects 0 rows', async () => {
      const insertEventMock = jest.fn();
      const fromMock = jest.fn((table: string) => {
        if (table === 'scans') {
          return {
            update: () => ({
              eq: () => ({
                select: () => ({
                  maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
                }),
              }),
            }),
          };
        }
        if (table === 'events') {
          return { insert: insertEventMock };
        }
        throw new Error(`Unexpected table: ${table}`);
      });

      mockCreateClient.mockResolvedValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: 'auth-user-b' } },
            error: null,
          }),
        },
        from: fromMock,
      });

      const req = new Request('http://localhost/api/scans/scan-a', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const res = await patchScanDetail(req, { params: Promise.resolve({ scanId: 'scan-a' }) });
      expect(res.status).toBe(404);
      expect(insertEventMock).not.toHaveBeenCalled();
    });

    it('cancels scan and records SCAN_CANCELLED event when owned by authenticated operator', async () => {
      const insertEventMock = jest.fn().mockResolvedValue({ error: null });
      const fromMock = jest.fn((table: string) => {
        if (table === 'scans') {
          return {
            update: () => ({
              eq: () => ({
                select: () => ({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: { id: 'scan-a', status: 'CANCELLED' },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === 'events') {
          return { insert: insertEventMock };
        }
        throw new Error(`Unexpected table: ${table}`);
      });

      mockCreateClient.mockResolvedValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: 'auth-user-a' } },
            error: null,
          }),
        },
        from: fromMock,
      });

      const req = new Request('http://localhost/api/scans/scan-a', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const res = await patchScanDetail(req, { params: Promise.resolve({ scanId: 'scan-a' }) });
      expect(res.status).toBe(200);
      expect(insertEventMock).toHaveBeenCalledWith(
        expect.objectContaining({
          scan_id: 'scan-a',
          event_type: 'SCAN_CANCELLED',
        })
      );
    });
  });

  describe('per-user cache isolation on cached GET routes', () => {
    it('GET /api/reports isolates cached responses per authenticated user', async () => {
      const makeReportsClient = (userId: string, title: string) => ({
        auth: {
          getUser: jest.fn().mockResolvedValue({ data: { user: { id: userId } }, error: null }),
        },
        from: jest.fn(() => ({
          select: () => ({
            order: () => ({
              limit: jest.fn().mockResolvedValue({
                data: [
                  {
                    id: `rep-${userId}`,
                    scan_id: `scan-${userId}`,
                    title,
                    summary: `Summary for ${userId}`,
                    created_at: '2026-01-01T00:00:00Z',
                    scans: null,
                  },
                ],
                error: null,
              }),
            }),
          }),
        })),
      });

      mockCreateClient.mockResolvedValueOnce(
        makeReportsClient('user-cache-a', 'CANARY_TENANT_A_REPORT')
      );
      const resA = await getReports();
      expect(resA.status).toBe(200);
      const bodyA = await resA.json();
      expect(JSON.stringify(bodyA)).toContain('CANARY_TENANT_A_REPORT');

      mockCreateClient.mockResolvedValueOnce(
        makeReportsClient('user-cache-b', 'TENANT_B_REPORT')
      );
      const resB = await getReports();
      expect(resB.status).toBe(200);
      const bodyB = await resB.json();
      expect(JSON.stringify(bodyB)).not.toContain('CANARY_TENANT_A_REPORT');
      expect(JSON.stringify(bodyB)).toContain('TENANT_B_REPORT');
    });

    it('GET /api/secrets isolates cached responses per authenticated user', async () => {
      const makeSecretsClient = (userId: string, title: string) => ({
        auth: {
          getUser: jest.fn().mockResolvedValue({ data: { user: { id: userId } }, error: null }),
        },
        from: jest.fn((table: string) => {
          if (table === 'scans') {
            return {
              select: () => ({
                order: jest.fn().mockResolvedValue({ data: [], error: null }),
              }),
            };
          }
          if (table === 'candidate_findings') {
            return {
              select: () => ({
                order: () => ({
                  limit: jest.fn().mockResolvedValue({
                    data: [
                      {
                        id: `cand-${userId}`,
                        scan_id: `scan-${userId}`,
                        title,
                        severity: 'critical',
                        confidence: 100,
                        reasoning: 'Detector: OpenAI',
                        created_at: '2026-01-01T00:00:00Z',
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === 'confirmed_findings') {
            return {
              select: () => ({
                order: () => ({
                  limit: jest.fn().mockResolvedValue({ data: [], error: null }),
                }),
              }),
            };
          }
          throw new Error(`Unexpected table: ${table}`);
        }),
      });

      mockCreateClient.mockResolvedValueOnce(
        makeSecretsClient('user-secrets-a', 'Exposed Secret: CANARY_TENANT_A_SECRET')
      );
      const resA = await getSecrets();
      expect(resA.status).toBe(200);
      const bodyA = await resA.json();
      expect(JSON.stringify(bodyA)).toContain('CANARY_TENANT_A_SECRET');

      mockCreateClient.mockResolvedValueOnce(
        makeSecretsClient('user-secrets-b', 'Exposed Secret: TENANT_B_SECRET')
      );
      const resB = await getSecrets();
      expect(resB.status).toBe(200);
      const bodyB = await resB.json();
      expect(JSON.stringify(bodyB)).not.toContain('CANARY_TENANT_A_SECRET');
      expect(JSON.stringify(bodyB)).toContain('TENANT_B_SECRET');
    });

    it('GET /api/dashboard/summary isolates cached responses per authenticated user', async () => {
      const makeSummaryClient = (userId: string, findingTitle: string) => ({
        auth: {
          getUser: jest.fn().mockResolvedValue({ data: { user: { id: userId } }, error: null }),
        },
        from: jest.fn((table: string) => ({
          select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
            if (opts?.head) {
              const countResult = Promise.resolve({ count: userId === 'user-sum-a' ? 5 : 1, error: null });
              const countChain: any = {
                in: () => countChain,
                eq: () => countChain,
                then: countResult.then.bind(countResult),
              };
              return countChain;
            }
            const rows =
              table === 'candidate_findings'
                ? [{ id: `f-${userId}`, title: findingTitle, severity: 'high', confidence: 90, reasoning: '', created_at: '2026-01-01T00:00:00Z' }]
                : [];
            return {
              order: () => ({
                limit: jest.fn().mockResolvedValue({ data: rows, error: null }),
              }),
              limit: jest.fn().mockResolvedValue({ data: rows, error: null }),
            };
          },
        })),
      });

      mockCreateClient.mockResolvedValueOnce(
        makeSummaryClient('user-sum-a', 'CANARY_TENANT_A_FINDING')
      );
      const resA = await getDashboardSummary();
      expect(resA.status).toBe(200);
      const bodyA = await resA.json();
      expect(bodyA.counts.totalScans).toBe(5);
      expect(JSON.stringify(bodyA)).toContain('CANARY_TENANT_A_FINDING');

      mockCreateClient.mockResolvedValueOnce(
        makeSummaryClient('user-sum-b', 'TENANT_B_FINDING')
      );
      const resB = await getDashboardSummary();
      expect(resB.status).toBe(200);
      const bodyB = await resB.json();
      expect(bodyB.counts.totalScans).toBe(1);
      expect(JSON.stringify(bodyB)).not.toContain('CANARY_TENANT_A_FINDING');
      expect(JSON.stringify(bodyB)).toContain('TENANT_B_FINDING');
    });
  });
});
