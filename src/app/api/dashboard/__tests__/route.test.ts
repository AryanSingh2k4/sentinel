/** @jest-environment node */

import { GET } from '../route';
import {
  ACTIVE_SCAN_STATUS_VALUES,
  CRITICAL_CONFIRMATION_SEVERITIES,
  DASHBOARD_CONFIRMED_FINDINGS_LIMIT,
  DASHBOARD_FALLBACK_EVENTS_LIMIT,
  DASHBOARD_FALLBACK_EVENTS_PER_SCAN,
  DASHBOARD_FALLBACK_REPORTS_LIMIT,
  DASHBOARD_FINDINGS_LIMIT,
  DASHBOARD_REASONING_PREVIEW_LENGTH,
  DASHBOARD_SCANS_LIMIT,
  DASHBOARD_TECH_DEFAULT_LIMIT,
  DASHBOARD_TECH_MAX_LIMIT,
  truncateReasoning,
} from '@/lib/dashboard/constants';

interface RecordedQuery {
  table: string;
  selectColumns: string;
  selectOptions?: { count?: string; head?: boolean };
  limit?: number;
  order?: { column: string; ascending?: boolean };
  filters: Array<{ op: string; column: string; value: unknown }>;
}

interface MockDatabase {
  scans: any[];
  events: any[];
  reports: any[];
  discovered_technologies: any[];
  candidate_findings: any[];
  confirmed_findings: any[];
}

let mockDb: MockDatabase;
let recordedQueries: RecordedQuery[] = [];
let mockAuthUser: { id: string; email: string } | null = { id: 'user-1', email: 'op@sentinel.local' };

function createQueryBuilder(table: keyof MockDatabase) {
  const query: RecordedQuery = {
    table,
    selectColumns: '',
    filters: [],
  };
  recordedQueries.push(query);

  const builder: any = {
    select(columns: string, options?: { count?: string; head?: boolean }) {
      query.selectColumns = columns;
      query.selectOptions = options;
      return builder;
    },
    order(column: string, opts?: { ascending?: boolean }) {
      query.order = { column, ascending: opts?.ascending ?? true };
      return builder;
    },
    limit(value: number) {
      query.limit = value;
      return builder;
    },
    eq(column: string, value: unknown) {
      query.filters.push({ op: 'eq', column, value });
      return builder;
    },
    in(column: string, values: unknown[]) {
      query.filters.push({ op: 'in', column, value: values });
      return builder;
    },
    then(resolve: (value: any) => void, reject?: (reason?: any) => void) {
      try {
        let rows = [...(mockDb[table] || [])];

        for (const filter of query.filters) {
          if (filter.op === 'eq') {
            rows = rows.filter((row) => row[filter.column] === filter.value);
          } else if (filter.op === 'in') {
            const set = new Set(filter.value as unknown[]);
            rows = rows.filter((row) => set.has(row[filter.column]));
          }
        }

        if (query.order) {
          const { column, ascending } = query.order;
          rows.sort((a, b) => {
            const av = a[column] ?? '';
            const bv = b[column] ?? '';
            if (av === bv) return 0;
            const cmp = av < bv ? -1 : 1;
            return ascending ? cmp : -cmp;
          });
        }

        const exactCount = rows.length;

        if (query.selectOptions?.head) {
          resolve({
            data: null,
            count: query.selectOptions.count === 'exact' ? exactCount : null,
            error: null,
          });
          return;
        }

        if (typeof query.limit === 'number') {
          rows = rows.slice(0, query.limit);
        }

        // Simulate column projection for candidate_findings and confirmed_findings joins
        if (table === 'candidate_findings') {
          const hasConfidence = /\bconfidence\b/.test(query.selectColumns);
          rows = rows.map((row) => {
            const projected: any = {
              id: row.id,
              title: row.title,
              severity: row.severity,
              reasoning: row.reasoning,
              created_at: row.created_at,
            };
            if (hasConfidence) projected.confidence = row.confidence;
            return projected;
          });
        } else if (table === 'confirmed_findings') {
          const includesJoinedReasoning = /candidate_findings\s*\([^)]*\breasoning\b/.test(
            query.selectColumns
          );
          rows = rows.map((row) => ({
            id: row.id,
            severity: row.severity,
            confirmed: row.confirmed,
            created_at: row.created_at,
            candidate_findings: row.candidate_findings
              ? includesJoinedReasoning
                ? {
                    title: row.candidate_findings.title,
                    reasoning: row.candidate_findings.reasoning,
                  }
                : {
                    title: row.candidate_findings.title,
                  }
              : null,
          }));
        }

        resolve({
          data: rows,
          count: query.selectOptions?.count === 'exact' ? exactCount : null,
          error: null,
        });
      } catch (err) {
        if (reject) reject(err);
      }
    },
  };

  return builder;
}

jest.mock('../../../../lib/agents/base', () => ({
  supabaseAdmin: {
    from: (table: keyof MockDatabase) => createQueryBuilder(table),
  },
}));

jest.mock('../../../../lib/supabase/server', () => ({
  createClient: jest.fn(async () => ({
    auth: {
      getUser: jest.fn(async () => ({ data: { user: mockAuthUser } })),
    },
  })),
}));

function buildSeededDatabase(): MockDatabase {
  const scans = Array.from({ length: 80 }, (_, idx) => {
    const isMissingTarget = idx >= 76;
    const status =
      idx < 10
        ? 'RECON'
        : idx < 15
          ? 'queued'
          : idx < 22
            ? 'ATTACK'
            : idx < 25
              ? 'PATCHING'
              : 'COMPLETED';
    return {
      id: `scan-${String(idx).padStart(3, '0')}`,
      status,
      started_at: new Date(Date.UTC(2026, 0, 1, 0, idx)).toISOString(),
      completed_at: status === 'COMPLETED' ? new Date(Date.UTC(2026, 0, 2, 0, idx)).toISOString() : null,
      profile: 'standard',
      target_id: `target-${idx}`,
      targets: isMissingTarget
        ? { id: `target-${idx}`, domain: 'Unknown Target', base_url: '' }
        : { id: `target-${idx}`, domain: `app-${idx}.example.com`, base_url: `https://app-${idx}.example.com` },
    };
  });

  // 30 events per missing-target scan to verify fallback events query is bounded
  const events: any[] = [];
  for (let i = 76; i < 80; i++) {
    for (let e = 0; e < 30; e++) {
      events.push({
        scan_id: `scan-${String(i).padStart(3, '0')}`,
        payload: e === 0 ? { target: `resolved-${i}.example.com` } : { log: `step-${e}` },
        created_at: new Date(Date.UTC(2026, 0, 1, 0, e)).toISOString(),
      });
    }
  }

  const reports = Array.from({ length: 10 }, (_, idx) => ({
    scan_id: `scan-${String(70 + idx).padStart(3, '0')}`,
    title: `Security Report - report-target-${70 + idx}.example.com`,
    summary: `Assessment for report-target-${70 + idx}.example.com`,
  }));

  const discovered_technologies = Array.from({ length: 120 }, (_, idx) => ({
    id: `tech-${idx}`,
    technology: `Tech-${idx}`,
    confidence: 95,
  }));

  const longReasoning = `Template: sqli-detect\n\nHTTP Request:\nGET /api/items?id=1' HTTP/1.1\n\nHTTP Response:\n${'A'.repeat(2000)}`;
  const candidate_findings = Array.from({ length: 140 }, (_, idx) => ({
    id: `cand-${idx}`,
    title: `Candidate Vuln ${idx}`,
    severity: idx % 3 === 0 ? 'critical' : idx % 3 === 1 ? 'high' : 'medium',
    confidence: 100,
    reasoning: idx % 2 === 0 ? longReasoning : 'Short reasoning note',
    created_at: new Date(Date.UTC(2026, 0, 1, 0, idx)).toISOString(),
  }));

  const confirmed_findings = Array.from({ length: 90 }, (_, idx) => {
    const confirmed = idx < 60;
    const severity = idx < 18 ? 'critical' : idx < 35 ? 'high' : idx < 60 ? 'medium' : 'low';
    return {
      id: `conf-${idx}`,
      severity,
      confirmed,
      created_at: new Date(Date.UTC(2026, 0, 1, 0, idx)).toISOString(),
      candidate_findings: {
        title: `Confirmed Vuln ${idx}`,
        reasoning: longReasoning,
      },
    };
  });

  return {
    scans,
    events,
    reports,
    discovered_technologies,
    candidate_findings,
    confirmed_findings,
  };
}

describe('GET /api/dashboard', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    recordedQueries = [];
    mockDb = buildSeededDatabase();
    mockAuthUser = { id: 'user-1', email: 'op@sentinel.local' };
  });

  afterAll(() => {
    (process.env as any).NODE_ENV = originalNodeEnv;
  });

  it('bounds every Supabase query with explicit .limit() or head: true count-only queries', async () => {
    const res = await GET(new Request('http://localhost:3000/api/dashboard'));
    expect(res.status).toBe(200);
    const body = await res.json();

    // Every single query executed must either be a head-only count query or specify an explicit .limit()
    expect(recordedQueries.length).toBeGreaterThan(0);
    for (const q of recordedQueries) {
      const isHeadCount = q.selectOptions?.head === true && q.selectOptions?.count === 'exact';
      const hasExplicitLimit = typeof q.limit === 'number' && q.limit > 0;
      expect(isHeadCount || hasExplicitLimit).toBe(true);
    }

    // Verify exact row limits on data queries
    const dataQueries = recordedQueries.filter((q) => !q.selectOptions?.head);
    const byTable = Object.fromEntries(dataQueries.map((q) => [q.table, q]));

    expect(byTable.scans.limit).toBe(DASHBOARD_SCANS_LIMIT);
    expect(byTable.discovered_technologies.limit).toBe(DASHBOARD_TECH_DEFAULT_LIMIT);
    expect(byTable.candidate_findings.limit).toBe(DASHBOARD_FINDINGS_LIMIT);
    expect(byTable.confirmed_findings.limit).toBe(DASHBOARD_CONFIRMED_FINDINGS_LIMIT);
    expect(byTable.events.limit).toBeLessThanOrEqual(DASHBOARD_FALLBACK_EVENTS_LIMIT);
    expect(byTable.reports.limit).toBeLessThanOrEqual(DASHBOARD_FALLBACK_REPORTS_LIMIT);

    // Verify returned array lengths respect limits
    expect(body.scans).toHaveLength(DASHBOARD_SCANS_LIMIT);
    expect(body.technologies).toHaveLength(DASHBOARD_TECH_DEFAULT_LIMIT);
    expect(body.findings).toHaveLength(DASHBOARD_FINDINGS_LIMIT);
    expect(body.confirmedFindings).toHaveLength(DASHBOARD_CONFIRMED_FINDINGS_LIMIT);
  });

  it('trims unused fields and truncates candidate_findings.reasoning previews', async () => {
    const res = await GET(new Request('http://localhost:3000/api/dashboard'));
    expect(res.status).toBe(200);
    const body = await res.json();

    const dataQueries = recordedQueries.filter((q) => !q.selectOptions?.head);
    const candidateQuery = dataQueries.find((q) => q.table === 'candidate_findings')!;
    const confirmedQuery = dataQueries.find((q) => q.table === 'confirmed_findings')!;

    // candidate_findings must not select unused confidence
    expect(candidateQuery.selectColumns).not.toMatch(/\bconfidence\b/);
    // confirmed_findings join must not select reasoning
    expect(confirmedQuery.selectColumns).not.toMatch(/\breasoning\b/);
    expect(confirmedQuery.selectColumns).toMatch(/candidate_findings\s*\(\s*title\s*\)/);

    // Returned candidate findings omit confidence and truncate reasoning <= 200 chars
    for (const finding of body.findings) {
      expect(finding).not.toHaveProperty('confidence');
      if (typeof finding.reasoning === 'string') {
        expect(finding.reasoning.length).toBeLessThanOrEqual(DASHBOARD_REASONING_PREVIEW_LENGTH);
      }
    }
    expect(body.findings.some((f: any) => f.reasoning?.endsWith('…'))).toBe(true);

    // Returned confirmed findings omit candidate_findings.reasoning
    for (const cf of body.confirmedFindings) {
      expect(cf.candidate_findings).toBeDefined();
      expect(cf.candidate_findings).not.toHaveProperty('reasoning');
      expect(typeof cf.candidate_findings.title).toBe('string');
    }
  });

  it('returns exact server-side KPI metrics and table totals even when rows exceed limits', async () => {
    const res = await GET(new Request('http://localhost:3000/api/dashboard'));
    expect(res.status).toBe(200);
    const body = await res.json();

    // Exact database counts from buildSeededDatabase():
    // scans: 80 total, 25 active (10 RECON + 5 queued + 7 ATTACK + 3 PATCHING)
    // technologies: 120 total
    // candidate_findings: 140 total
    // confirmed_findings: 90 total, 60 confirmed (verified), 35 critical/high confirmed (18 critical + 17 high)
    // pendingReviewCount: max(0, 140 - 90) = 50
    expect(body.totals).toEqual({
      scansTotal: 80,
      technologiesTotal: 120,
      findingsTotal: 140,
      confirmedFindingsTotal: 90,
    });

    expect(body.metrics).toEqual({
      activeScanCount: 25,
      criticalConfirmedCount: 35,
      pendingReviewCount: 50,
      verifiedCount: 60,
    });

    // Ensure count queries use exact domain predicates
    const headQueries = recordedQueries.filter((q) => q.selectOptions?.head === true);
    const activeScansCountQuery = headQueries.find(
      (q) => q.table === 'scans' && q.filters.some((f) => f.op === 'in' && f.column === 'status')
    );
    expect(activeScansCountQuery?.filters[0].value).toEqual(ACTIVE_SCAN_STATUS_VALUES);

    const criticalConfirmedQuery = headQueries.find(
      (q) =>
        q.table === 'confirmed_findings' &&
        q.filters.some((f) => f.op === 'eq' && f.column === 'confirmed' && f.value === true) &&
        q.filters.some((f) => f.op === 'in' && f.column === 'severity')
    );
    expect(
      criticalConfirmedQuery?.filters.find((f) => f.column === 'severity')?.value
    ).toEqual([...CRITICAL_CONFIRMATION_SEVERITIES]);
  });

  it('supports includeAllTech=true with an upper cap on discovered_technologies', async () => {
    const res = await GET(new Request('http://localhost:3000/api/dashboard?includeAllTech=true'));
    expect(res.status).toBe(200);
    const body = await res.json();

    const techQuery = recordedQueries.find(
      (q) => q.table === 'discovered_technologies' && !q.selectOptions?.head
    )!;
    expect(techQuery.limit).toBe(DASHBOARD_TECH_MAX_LIMIT);
    expect(body.technologies).toHaveLength(DASHBOARD_TECH_MAX_LIMIT);
    expect(body.totals.technologiesTotal).toBe(120);
  });

  it('bounds fallback events and reports queries to missing-target scans within the capped scan list', async () => {
    // Make all 80 scans missing targets so missingTargetScanIds is bounded to DASHBOARD_SCANS_LIMIT (50)
    mockDb.scans = mockDb.scans.map((scan) => ({
      ...scan,
      targets: { id: scan.target_id, domain: 'Unknown Target', base_url: '' },
    }));

    const res = await GET(new Request('http://localhost:3000/api/dashboard'));
    expect(res.status).toBe(200);

    const eventsQuery = recordedQueries.find((q) => q.table === 'events')!;
    const reportsQuery = recordedQueries.find((q) => q.table === 'reports')!;

    const eventScanIds = eventsQuery.filters.find((f) => f.column === 'scan_id')?.value as string[];
    const reportScanIds = reportsQuery.filters.find((f) => f.column === 'scan_id')?.value as string[];

    expect(eventScanIds).toHaveLength(DASHBOARD_SCANS_LIMIT);
    expect(reportScanIds).toHaveLength(DASHBOARD_SCANS_LIMIT);
    expect(eventsQuery.limit).toBe(
      Math.min(DASHBOARD_SCANS_LIMIT * DASHBOARD_FALLBACK_EVENTS_PER_SCAN, DASHBOARD_FALLBACK_EVENTS_LIMIT)
    );
    expect(reportsQuery.limit).toBe(DASHBOARD_FALLBACK_REPORTS_LIMIT);
  });

  it('preserves production 401 authentication guard', async () => {
    (process.env as any).NODE_ENV = 'production';
    mockAuthUser = null;

    const res = await GET(new Request('http://localhost:3000/api/dashboard'));
    expect(res.status).toBe(401);
    expect(recordedQueries).toHaveLength(0);

    (process.env as any).NODE_ENV = originalNodeEnv;
  });

  it('truncates reasoning strings cleanly via truncateReasoning helper', () => {
    expect(truncateReasoning(null)).toBeNull();
    expect(truncateReasoning(undefined)).toBeUndefined();
    expect(truncateReasoning('short')).toBe('short');

    const exact = 'x'.repeat(200);
    expect(truncateReasoning(exact)).toBe(exact);

    const over = 'x'.repeat(250);
    const preview = truncateReasoning(over)!;
    expect(preview.length).toBe(200);
    expect(preview.endsWith('…')).toBe(true);
  });
});
