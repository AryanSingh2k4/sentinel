/** @jest-environment node */

import { GET as getReport } from '@/app/api/reports/[scanId]/route';
import { GET as getScan } from '@/app/api/scans/[scanId]/route';
import { GET as getDashboard } from '@/app/api/dashboard/route';
import { GET as getSecrets } from '@/app/api/secrets/route';
import { supabaseAdmin } from '@/lib/agents/base';
import { createClient } from '@/lib/supabase/server';

jest.mock('../../../lib/agents/base', () => ({
  supabaseAdmin: {
    from: jest.fn(),
  },
}));

jest.mock('../../../lib/supabase/server', () => ({
  createClient: jest.fn(),
}));

interface QueryCallRecord {
  table: string;
  selectClause?: string;
  filters: Array<{ op: string; args: unknown[] }>;
  isUpdate?: boolean;
  updatePayload?: unknown;
}

interface MockQueryResult {
  data?: unknown;
  error?: unknown;
  count?: number | null;
}

type TableHandler = (record: QueryCallRecord) => MockQueryResult;

interface MockQueryBuilder {
  select: jest.Mock;
  update: jest.Mock;
  eq: jest.Mock;
  in: jest.Mock;
  order: jest.Mock;
  limit: jest.Mock;
  single: jest.Mock;
  maybeSingle: jest.Mock;
  then: (
    onFulfilled?: ((value: MockQueryResult) => unknown) | null,
    onRejected?: ((reason: unknown) => unknown) | null
  ) => Promise<unknown>;
  catch: (onRejected?: ((reason: unknown) => unknown) | null) => Promise<unknown>;
  finally: (onFinally?: (() => void) | null) => Promise<MockQueryResult>;
}

function createMockSupabase(
  handler: TableHandler,
  options?: { delayMs?: number | ((record: QueryCallRecord) => number) }
) {
  const calls: QueryCallRecord[] = [];
  let inFlight = 0;
  let maxConcurrent = 0;
  const queryTimings: Array<{ table: string; startMs: number; endMs: number }> = [];
  const t0 = performance.now();

  const fromMock = (supabaseAdmin.from as jest.Mock).mockImplementation((table: string) => {
    const record: QueryCallRecord = { table, filters: [] };
    calls.push(record);

    const execute = (): Promise<MockQueryResult> => {
      const delay =
        typeof options?.delayMs === 'function'
          ? options.delayMs(record)
          : (options?.delayMs ?? 0);

      const startMs = performance.now() - t0;
      inFlight += 1;
      if (inFlight > maxConcurrent) {
        maxConcurrent = inFlight;
      }

      const finish = () => {
        inFlight -= 1;
        queryTimings.push({ table, startMs, endMs: performance.now() - t0 });
        return handler(record);
      };

      if (delay > 0) {
        return new Promise((resolve) => {
          setTimeout(() => resolve(finish()), delay);
        });
      }
      return Promise.resolve(finish());
    };

    const builder: MockQueryBuilder = {
      select: jest.fn((clause?: string) => {
        record.selectClause = clause;
        return builder;
      }),
      update: jest.fn((payload: unknown) => {
        record.isUpdate = true;
        record.updatePayload = payload;
        return builder;
      }),
      eq: jest.fn((...args: unknown[]) => {
        record.filters.push({ op: 'eq', args });
        return builder;
      }),
      in: jest.fn((...args: unknown[]) => {
        record.filters.push({ op: 'in', args });
        return builder;
      }),
      order: jest.fn((...args: unknown[]) => {
        record.filters.push({ op: 'order', args });
        return builder;
      }),
      limit: jest.fn((...args: unknown[]) => {
        record.filters.push({ op: 'limit', args });
        return builder;
      }),
      single: jest.fn(() => {
        record.filters.push({ op: 'single', args: [] });
        return builder;
      }),
      maybeSingle: jest.fn(() => {
        record.filters.push({ op: 'maybeSingle', args: [] });
        return builder;
      }),
      then: (onFulfilled, onRejected) => execute().then(onFulfilled, onRejected),
      catch: (onRejected) => execute().catch(onRejected),
      finally: (onFinally) => execute().finally(onFinally),
    };

    return builder;
  });

  return {
    fromMock,
    calls,
    getMaxConcurrent: () => maxConcurrent,
    queryTimings,
  };
}

function mockAuthUser(user: { id: string } | null = { id: 'user-1' }) {
  (createClient as jest.Mock).mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user } }),
    },
  });
}

describe('Parallelized Supabase API routes', () => {
  const originalEnv = process.env;
  let mockNow = Date.now();

  beforeEach(() => {
    jest.clearAllMocks();
    mockNow += 10_000;
    jest.spyOn(Date, 'now').mockReturnValue(mockNow);
    process.env = { ...originalEnv, NODE_ENV: 'test', ENFORCE_AUTH: 'false' };
    mockAuthUser({ id: 'user-1' });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('GET /api/reports/[scanId]', () => {
    const scanId = 'scan-12345678-abcd';

    const populatedHandler: TableHandler = (rec) => {
      switch (rec.table) {
        case 'scans':
          return {
            data: {
              id: scanId,
              status: 'COMPLETED',
              started_at: '2026-01-01T00:00:00Z',
              completed_at: '2026-01-01T00:05:00Z',
              profile: 'full',
              targets: { domain: 'example.com', base_url: 'https://example.com' },
            },
            error: null,
          };
        case 'reports':
          return {
            data: {
              id: 'rep-1',
              title: 'Security Report - example.com',
              summary: 'Executive summary text',
            },
            error: null,
          };
        case 'discovered_technologies':
          return {
            data: [{ id: 't-1', technology: 'Next.js', confidence: 95 }],
            error: null,
          };
        case 'discovered_urls':
          return { data: null, count: 42, error: null };
        case 'candidate_findings':
          return {
            data: [
              { id: 'cf-1', title: 'SQL Injection', reasoning: 'Details', confidence: 90, severity: 'high' },
              { id: 'cf-2', title: 'Info Leak', reasoning: 'Minor', confidence: 60, severity: 'low' },
            ],
            error: null,
          };
        case 'confirmed_findings':
          return {
            data: [
              {
                id: 'conf-1',
                severity: 'high',
                confirmed: true,
                created_at: '2026-01-01T00:03:00Z',
                candidate_findings: {
                  id: 'cf-1',
                  title: 'SQL Injection',
                  reasoning: 'Details',
                  confidence: 90,
                },
              },
              {
                id: 'conf-2',
                severity: 'low',
                confirmed: false,
                created_at: '2026-01-01T00:04:00Z',
                candidate_findings: {
                  id: 'cf-2',
                  title: 'Info Leak',
                  reasoning: 'Minor',
                  confidence: 60,
                },
              },
            ],
            error: null,
          };
        case 'events': {
          const isPatchEvent = rec.filters.some(
            (f) => f.op === 'eq' && f.args[0] === 'event_type' && f.args[1] === 'PATCHES_STORED'
          );
          if (isPatchEvent) {
            return {
              data: [{ payload: JSON.stringify({ patches: [{ file: 'src/a.ts', diff: '+fix' }] }) }],
              error: null,
            };
          }
          return {
            data: [{ payload: { target: 'https://example.com' } }],
            error: null,
          };
        }
        default:
          return { data: [], error: null };
      }
    };

    it('returns populated report payload and uses candidate_findings!inner join filter', async () => {
      const mock = createMockSupabase(populatedHandler);
      const res = await getReport(new Request(`http://localhost/api/reports/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body.meta).toMatchObject({
        reportId: 'rep-1',
        scanId,
        target: 'example.com',
        baseUrl: 'https://example.com',
        status: 'COMPLETED',
        startedAt: '2026-01-01T00:00:00Z',
        completedAt: '2026-01-01T00:05:00Z',
      });
      expect(body.summary).toEqual({
        title: 'Security Report - example.com',
        executiveSummary: 'Executive summary text',
        urlsMapped: 42,
        technologiesFound: 1,
        candidateFindingsCount: 2,
        confirmedVulnerabilitiesCount: 1,
        falsePositivesCount: 1,
        severityBreakdown: { critical: 0, high: 1, medium: 0, low: 0 },
      });
      expect(body.technologies).toHaveLength(1);
      expect(body.verifiedFindings).toHaveLength(1);
      expect(body.verifiedFindings[0].candidate_findings).toEqual({
        id: 'cf-1',
        title: 'SQL Injection',
        reasoning: 'Details',
        confidence: 90,
      });
      expect(body.falsePositives).toHaveLength(1);
      expect(body.candidateFindings).toHaveLength(2);
      expect(body.patches).toEqual([{ file: 'src/a.ts', diff: '+fix' }]);

      const confirmedCall = mock.calls.find((c) => c.table === 'confirmed_findings');
      expect(confirmedCall).toBeDefined();
      expect(confirmedCall?.selectClause).toContain('candidate_findings!inner');
      expect(confirmedCall?.filters).toContainEqual({
        op: 'eq',
        args: ['candidate_findings.scan_id', scanId],
      });
    });

    it('supports download=json with attachment headers', async () => {
      createMockSupabase(populatedHandler);
      const res = await getReport(
        new Request(`http://localhost/api/reports/${scanId}?download=json`),
        { params: Promise.resolve({ scanId }) }
      );

      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('application/json');
      expect(res.headers.get('Content-Disposition')).toBe(
        `attachment; filename="sentinel-report-example.com-${scanId.slice(0, 8)}.json"`
      );
      const body = JSON.parse(await res.text());
      expect(body.meta.scanId).toBe(scanId);
    });

    it('handles empty related tables with fallback defaults', async () => {
      createMockSupabase((rec) => {
        if (rec.table === 'scans') {
          return {
            data: {
              id: scanId,
              status: 'COMPLETED',
              started_at: null,
              completed_at: null,
              profile: 'quick',
              targets: { domain: 'empty.test', base_url: 'https://empty.test' },
            },
            error: null,
          };
        }
        if (rec.table === 'reports') return { data: null, error: null };
        if (rec.table === 'discovered_urls') return { data: null, count: 0, error: null };
        return { data: [], error: null };
      });

      const res = await getReport(new Request(`http://localhost/api/reports/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.meta.reportId).toBeNull();
      expect(body.summary.title).toBe('Security Assessment Report - empty.test');
      expect(body.summary.urlsMapped).toBe(0);
      expect(body.verifiedFindings).toEqual([]);
      expect(body.falsePositives).toEqual([]);
      expect(body.patches).toEqual([]);
    });

    it('returns 404 when scan record is missing', async () => {
      createMockSupabase((rec) => {
        if (rec.table === 'scans') return { data: null, error: { message: 'Not found' } };
        return { data: [], error: null };
      });

      const res = await getReport(new Request(`http://localhost/api/reports/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });

      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'Scan not found' });
    });

    it('returns 401 in production when ENFORCE_AUTH is true and user is null', async () => {
      process.env = { ...originalEnv, NODE_ENV: 'production', ENFORCE_AUTH: 'true' };
      mockAuthUser(null);

      const res = await getReport(new Request(`http://localhost/api/reports/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });

      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: 'Unauthorized' });
    });
  });

  describe('GET /api/scans/[scanId]', () => {
    const scanId = 'scan-abcdef12';

    const populatedHandler: TableHandler = (rec) => {
      if (rec.isUpdate) {
        return { data: null, error: null };
      }
      switch (rec.table) {
        case 'scans':
          return {
            data: {
              id: scanId,
              status: 'RUNNING',
              started_at: '2026-01-01T00:00:00Z',
              completed_at: null,
              profile: 'standard',
              target_id: 'target-1',
              targets: {
                id: 'target-1',
                domain: 'app.example.com',
                base_url: 'https://app.example.com',
                status: 'active',
                created_at: '2026-01-01T00:00:00Z',
              },
            },
            error: null,
          };
        case 'events':
          return {
            data: [{ id: 'ev-1', scan_id: scanId, created_at: '2026-01-01T00:00:01Z', payload: {} }],
            error: null,
          };
        case 'discovered_urls':
          return { data: [{ id: 'u-1', url: 'https://app.example.com/login' }], error: null };
        case 'discovered_technologies':
          return { data: [{ id: 't-1', technology: 'React', confidence: 99 }], error: null };
        case 'candidate_findings':
          return {
            data: [{ id: 'cf-1', title: 'XSS', reasoning: 'Reflected', confidence: 88 }],
            error: null,
          };
        case 'confirmed_findings':
          return {
            data: [
              {
                id: 'conf-1',
                severity: 'high',
                confirmed: true,
                created_at: '2026-01-01T00:02:00Z',
                candidate_finding_id: 'cf-1',
                candidate_findings: {
                  id: 'cf-1',
                  title: 'XSS',
                  reasoning: 'Reflected',
                  confidence: 88,
                },
              },
            ],
            error: null,
          };
        default:
          return { data: [], error: null };
      }
    };

    it('returns populated scan detail payload and uses candidate_findings!inner join filter', async () => {
      const mock = createMockSupabase(populatedHandler);
      const res = await getScan(new Request(`http://localhost/api/scans/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.scan).toEqual({
        id: scanId,
        target: 'app.example.com',
        target_raw: 'app.example.com',
        base_url: 'https://app.example.com',
        target_type: 'web',
        status: 'RUNNING',
        started_at: '2026-01-01T00:00:00Z',
        completed_at: null,
        profile: 'standard',
      });
      expect(body.events).toHaveLength(1);
      expect(body.discovered_urls).toHaveLength(1);
      expect(body.discovered_technologies).toHaveLength(1);
      expect(body.candidate_findings).toHaveLength(1);
      expect(body.confirmed_findings).toHaveLength(1);

      const confirmedCall = mock.calls.find((c) => c.table === 'confirmed_findings');
      expect(confirmedCall?.selectClause).toContain('candidate_findings!inner');
      expect(confirmedCall?.filters).toContainEqual({
        op: 'eq',
        args: ['candidate_findings.scan_id', scanId],
      });
      expect(mock.calls.some((c) => c.isUpdate)).toBe(false);
    });

    it('updates started_at after the read wave when scan.started_at is null', async () => {
      const mock = createMockSupabase((rec) => {
        if (rec.table === 'scans' && !rec.isUpdate) {
          return {
            data: {
              id: scanId,
              status: 'RUNNING',
              started_at: null,
              completed_at: null,
              profile: 'standard',
              target_id: 'target-1',
              targets: { domain: 'app.example.com', base_url: 'https://app.example.com' },
            },
            error: null,
          };
        }
        return populatedHandler(rec);
      });

      const res = await getScan(new Request(`http://localhost/api/scans/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.scan.started_at).toBe('2026-01-01T00:00:01Z');

      const updateCall = mock.calls.find((c) => c.table === 'scans' && c.isUpdate);
      expect(updateCall).toBeDefined();
      expect(updateCall?.updatePayload).toEqual({ started_at: '2026-01-01T00:00:01Z' });
    });

    it('returns 404 when scan record is missing', async () => {
      createMockSupabase((rec) => {
        if (rec.table === 'scans') return { data: null, error: { message: 'Missing' } };
        return { data: [], error: null };
      });

      const res = await getScan(new Request(`http://localhost/api/scans/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });

      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'Scan not found' });
    });

    it('logs non-fatal table errors and returns empty arrays for failed tables', async () => {
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      createMockSupabase((rec) => {
        if (rec.table === 'scans') return populatedHandler(rec);
        return { data: null, error: { message: `${rec.table} error` } };
      });

      const res = await getScan(new Request(`http://localhost/api/scans/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.events).toEqual([]);
      expect(body.discovered_urls).toEqual([]);
      expect(body.discovered_technologies).toEqual([]);
      expect(body.candidate_findings).toEqual([]);
      expect(body.confirmed_findings).toEqual([]);

      expect(errorSpy).toHaveBeenCalledWith('Failed to fetch events:', { message: 'events error' });
      expect(errorSpy).toHaveBeenCalledWith('Failed to fetch discovered urls:', { message: 'discovered_urls error' });
      expect(errorSpy).toHaveBeenCalledWith('Failed to fetch technologies:', { message: 'discovered_technologies error' });
      expect(errorSpy).toHaveBeenCalledWith('Failed to fetch candidate findings:', { message: 'candidate_findings error' });
      expect(errorSpy).toHaveBeenCalledWith('Failed to fetch confirmed findings:', { message: 'confirmed_findings error' });

      errorSpy.mockRestore();
    });
  });

  describe('GET /api/dashboard', () => {
    it('returns populated dashboard data without fallback queries when all targets are present', async () => {
      const mock = createMockSupabase((rec) => {
        switch (rec.table) {
          case 'scans':
            return {
              data: [
                {
                  id: 'scan-1',
                  status: 'COMPLETED',
                  started_at: '2026-01-01T00:00:00Z',
                  completed_at: '2026-01-01T00:05:00Z',
                  profile: 'full',
                  target_id: 't-1',
                  targets: { id: 't-1', domain: 'example.com', base_url: 'https://example.com' },
                },
              ],
              error: null,
            };
          case 'discovered_technologies':
            return { data: [{ id: 'tech-1', technology: 'Node.js', confidence: 90 }], error: null };
          case 'candidate_findings':
            return { data: [{ id: 'cf-1', title: 'SSRF', severity: 'high' }], error: null };
          case 'confirmed_findings':
            return {
              data: [{ id: 'conf-1', severity: 'high', confirmed: true, candidate_findings: { title: 'SSRF', reasoning: 'x' } }],
              error: null,
            };
          default:
            return { data: [], error: null };
        }
      });

      const res = await getDashboard();
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body.scans).toHaveLength(1);
      expect(body.scans[0].target).toBe('example.com');
      expect(body.technologies).toHaveLength(1);
      expect(body.findings).toHaveLength(1);
      expect(body.confirmedFindings).toHaveLength(1);
      expect(mock.calls.some((c) => c.table === 'events' || c.table === 'reports')).toBe(false);
    });

    it('resolves missing targets via chained events and reports fallback', async () => {
      const mock = createMockSupabase((rec) => {
        switch (rec.table) {
          case 'scans':
            return {
              data: [
                {
                  id: 'scan-missing',
                  status: 'COMPLETED',
                  started_at: '2026-01-01T00:00:00Z',
                  completed_at: null,
                  profile: 'full',
                  target_id: null,
                  targets: null,
                },
              ],
              error: null,
            };
          case 'events':
            return {
              data: [{ scan_id: 'scan-missing', payload: { target: 'https://github.com/org/repo' } }],
              error: null,
            };
          case 'reports':
            return {
              data: [{ scan_id: 'scan-missing', title: 'Report - org/repo', summary: 'Done' }],
              error: null,
            };
          default:
            return { data: [], error: null };
        }
      });

      const res = await getDashboard();
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body.scans).toHaveLength(1);
      expect(body.scans[0].target).toBe('github.com/org/repo');
      expect(body.scans[0].target_type).toBe('git');
      expect(mock.calls.some((c) => c.table === 'events')).toBe(true);
      expect(mock.calls.some((c) => c.table === 'reports')).toBe(true);
    });

    it('returns empty arrays when tables have no rows', async () => {
      createMockSupabase(() => ({ data: [], error: null }));

      const res = await getDashboard();
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        scans: [],
        technologies: [],
        findings: [],
        confirmedFindings: [],
      });
    });

    it('returns 401 in production when user is null', async () => {
      process.env = { ...originalEnv, NODE_ENV: 'production' };
      mockAuthUser(null);

      const res = await getDashboard();
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: 'Unauthorized' });
    });
  });

  describe('GET /api/secrets', () => {
    it('returns populated metrics, secrets, and git scan history', async () => {
      createMockSupabase((rec) => {
        switch (rec.table) {
          case 'scans':
            return {
              data: [
                {
                  id: 'git-scan-1',
                  status: 'COMPLETED',
                  started_at: '2026-01-01T00:00:00Z',
                  completed_at: '2026-01-01T00:01:30Z',
                  targets: {
                    id: 't-1',
                    domain: 'https://github.com/acme/webapp',
                    base_url: 'https://github.com/acme/webapp',
                  },
                },
              ],
              error: null,
            };
          case 'candidate_findings':
            return {
              data: [
                {
                  id: 'cand-1',
                  scan_id: 'git-scan-1',
                  title: 'Exposed Secret: AWS in src/config.ts',
                  severity: 'critical',
                  confidence: 100,
                  reasoning: 'Detector: AWS\nFile: src/config.ts\nLine: 12\nVERIFIED LIVE',
                  created_at: '2026-01-01T00:01:00Z',
                },
                {
                  id: 'cand-2',
                  scan_id: 'git-scan-1',
                  title: 'Exposed Secret: Generic in test/mock.ts',
                  severity: 'high',
                  confidence: 70,
                  reasoning: 'Detector: Generic\nFile: test/mock.ts',
                  created_at: '2026-01-01T00:01:10Z',
                },
              ],
              error: null,
            };
          case 'confirmed_findings':
            return {
              data: [
                {
                  id: 'conf-1',
                  candidate_finding_id: 'cand-1',
                  severity: 'critical',
                  confirmed: true,
                  created_at: '2026-01-01T00:01:20Z',
                },
                {
                  id: 'conf-2',
                  candidate_finding_id: 'cand-2',
                  severity: 'high',
                  confirmed: false,
                  created_at: '2026-01-01T00:01:25Z',
                },
              ],
              error: null,
            };
          default:
            return { data: [], error: null };
        }
      });

      const res = await getSecrets();
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body.metrics).toEqual({
        totalRepositoriesAudited: 1,
        verifiedActiveKeysCount: 1,
        totalSecretsCount: 2,
        falsePositivesFilteredCount: 1,
        detectorBreakdown: { AWS: 1, Generic: 1 },
      });
      expect(body.secrets).toHaveLength(2);
      expect(body.secrets[0].triageStatus).toBe('CONFIRMED');
      expect(body.secrets[1].triageStatus).toBe('FALSE_POSITIVE');
      expect(body.scans).toHaveLength(1);
      expect(body.scans[0].duration).toBe('1m 30s');
    });

    it('returns empty metrics and arrays when no secrets or scans exist', async () => {
      createMockSupabase(() => ({ data: [], error: null }));

      const res = await getSecrets();
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        metrics: {
          totalRepositoriesAudited: 0,
          verifiedActiveKeysCount: 0,
          totalSecretsCount: 0,
          falsePositivesFilteredCount: 0,
          detectorBreakdown: {},
        },
        secrets: [],
        scans: [],
      });
    });

    it.each(['scans', 'candidate_findings', 'confirmed_findings'])(
      'returns 500 when %s query returns an error',
      async (failingTable) => {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        createMockSupabase((rec) => {
          if (rec.table === failingTable) {
            return { data: null, error: new Error(`${failingTable} failed`) };
          }
          return { data: [], error: null };
        });

        const res = await getSecrets();
        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal Server Error' });
        expect(errorSpy).toHaveBeenCalledWith(
          'Secret Scanner API error:',
          expect.objectContaining({ message: `${failingTable} failed` })
        );
        errorSpy.mockRestore();
      }
    );
  });

  describe('Concurrency and latency benchmarks (simulated per-query DB delay)', () => {
    const QUERY_DELAY_MS = 60;

    it('reports/[scanId] executes all 8 queries in 1 parallel wave (~1 query duration)', async () => {
      const scanId = 'timing-report-1';
      const mock = createMockSupabase(
        (rec) => {
          if (rec.table === 'scans') {
            return {
              data: {
                id: scanId,
                status: 'COMPLETED',
                started_at: '2026-01-01T00:00:00Z',
                completed_at: '2026-01-01T00:01:00Z',
                profile: 'full',
                targets: { domain: 'example.com', base_url: 'https://example.com' },
              },
              error: null,
            };
          }
          if (rec.table === 'candidate_findings') {
            return { data: [{ id: 'cf-1', title: 'Bug', reasoning: 'x', confidence: 90 }], error: null };
          }
          return { data: [], count: 0, error: null };
        },
        { delayMs: QUERY_DELAY_MS }
      );

      const start = performance.now();
      const res = await getReport(new Request(`http://localhost/api/reports/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });
      const elapsed = performance.now() - start;

      expect(res.status).toBe(200);
      expect(mock.calls).toHaveLength(8);
      expect(mock.getMaxConcurrent()).toBe(8);
      // 8 sequential queries would take >= 480ms; 1 parallel wave takes ~60ms
      expect(elapsed).toBeLessThan(QUERY_DELAY_MS * 2.5);
    });

    it('scans/[scanId] executes all 6 read queries in 1 parallel wave (~1 query duration)', async () => {
      const scanId = 'timing-scan-1';
      const mock = createMockSupabase(
        (rec) => {
          if (rec.table === 'scans') {
            return {
              data: {
                id: scanId,
                status: 'RUNNING',
                started_at: '2026-01-01T00:00:00Z',
                completed_at: null,
                profile: 'full',
                target_id: 't-1',
                targets: { domain: 'example.com', base_url: 'https://example.com' },
              },
              error: null,
            };
          }
          if (rec.table === 'candidate_findings') {
            return { data: [{ id: 'cf-1', title: 'Bug' }], error: null };
          }
          return { data: [], error: null };
        },
        { delayMs: QUERY_DELAY_MS }
      );

      const start = performance.now();
      const res = await getScan(new Request(`http://localhost/api/scans/${scanId}`), {
        params: Promise.resolve({ scanId }),
      });
      const elapsed = performance.now() - start;

      expect(res.status).toBe(200);
      expect(mock.calls).toHaveLength(6);
      expect(mock.getMaxConcurrent()).toBe(6);
      // 6 sequential queries would take >= 360ms; 1 parallel wave takes ~60ms
      expect(elapsed).toBeLessThan(QUERY_DELAY_MS * 2.5);
    });

    it('dashboard executes 4 queries in 1 parallel wave on the normal path', async () => {
      const mock = createMockSupabase(
        (rec) => {
          if (rec.table === 'scans') {
            return {
              data: [
                {
                  id: 's-1',
                  status: 'COMPLETED',
                  started_at: '2026-01-01T00:00:00Z',
                  completed_at: null,
                  profile: 'full',
                  target_id: 't-1',
                  targets: { id: 't-1', domain: 'example.com', base_url: 'https://example.com' },
                },
              ],
              error: null,
            };
          }
          return { data: [], error: null };
        },
        { delayMs: QUERY_DELAY_MS }
      );

      const start = performance.now();
      const res = await getDashboard();
      const elapsed = performance.now() - start;

      expect(res.status).toBe(200);
      expect(mock.calls).toHaveLength(4);
      expect(mock.getMaxConcurrent()).toBe(4);
      // 4 sequential queries would take >= 240ms; 1 parallel wave takes ~60ms
      expect(elapsed).toBeLessThan(QUERY_DELAY_MS * 2.5);
    });

    it('dashboard overlaps fallback events/reports with top-level queries (~2 query durations)', async () => {
      const mock = createMockSupabase(
        (rec) => {
          if (rec.table === 'scans') {
            return {
              data: [
                {
                  id: 's-missing',
                  status: 'COMPLETED',
                  started_at: '2026-01-01T00:00:00Z',
                  completed_at: null,
                  profile: 'full',
                  target_id: null,
                  targets: null,
                },
              ],
              error: null,
            };
          }
          return { data: [], error: null };
        },
        {
          // Make top-level non-scans queries slower (2x) while scans + fallback are 1x each.
          // If fallback overlaps with top-level queries, total time is ~2x instead of ~3x or ~5x.
          delayMs: (rec) =>
            rec.table === 'scans' || rec.table === 'events' || rec.table === 'reports'
              ? QUERY_DELAY_MS
              : QUERY_DELAY_MS * 2,
        }
      );

      const start = performance.now();
      const res = await getDashboard();
      const elapsed = performance.now() - start;

      expect(res.status).toBe(200);
      expect(mock.calls).toHaveLength(6);
      expect(mock.getMaxConcurrent()).toBeGreaterThanOrEqual(4);
      // Overlapping fallback completes in ~120ms (2x); waiting for top-level queries first would take ~180ms (3x),
      // and sequential execution would take ~480ms.
      expect(elapsed).toBeLessThan(QUERY_DELAY_MS * 2.8);
    });

    it('secrets executes all 3 queries in 1 parallel wave (~1 query duration)', async () => {
      const mock = createMockSupabase(() => ({ data: [], error: null }), {
        delayMs: QUERY_DELAY_MS,
      });

      const start = performance.now();
      const res = await getSecrets();
      const elapsed = performance.now() - start;

      expect(res.status).toBe(200);
      expect(mock.calls).toHaveLength(3);
      expect(mock.getMaxConcurrent()).toBe(3);
      // 3 sequential queries would take >= 180ms; 1 parallel wave takes ~60ms
      expect(elapsed).toBeLessThan(QUERY_DELAY_MS * 2.2);
    });
  });
});
