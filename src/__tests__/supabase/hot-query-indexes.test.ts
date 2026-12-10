/**
 * @jest-environment node
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

interface ExpectedIndex {
  name: string;
  table: string;
  definitionPattern: RegExp;
}

const EXPECTED_HOT_QUERY_INDEXES: ExpectedIndex[] = [
  {
    name: 'idx_discovered_urls_scan_id',
    table: 'discovered_urls',
    definitionPattern:
      /CREATE INDEX idx_discovered_urls_scan_id ON public\.discovered_urls USING btree \(scan_id\)/,
  },
  {
    name: 'idx_discovered_technologies_scan_id',
    table: 'discovered_technologies',
    definitionPattern:
      /CREATE INDEX idx_discovered_technologies_scan_id ON public\.discovered_technologies USING btree \(scan_id\)/,
  },
  {
    name: 'idx_confirmed_findings_candidate_finding_id',
    table: 'confirmed_findings',
    definitionPattern:
      /CREATE INDEX idx_confirmed_findings_candidate_finding_id ON public\.confirmed_findings USING btree \(candidate_finding_id\)/,
  },
  {
    name: 'idx_reports_scan_id',
    table: 'reports',
    definitionPattern:
      /CREATE INDEX idx_reports_scan_id ON public\.reports USING btree \(scan_id\)/,
  },
  {
    name: 'idx_scans_target_id',
    table: 'scans',
    definitionPattern:
      /CREATE INDEX idx_scans_target_id ON public\.scans USING btree \(target_id\)/,
  },
  {
    name: 'idx_scans_started_at_desc',
    table: 'scans',
    definitionPattern:
      /CREATE INDEX idx_scans_started_at_desc ON public\.scans USING btree \(started_at DESC\)/,
  },
  {
    name: 'idx_targets_domain',
    table: 'targets',
    definitionPattern:
      /CREATE INDEX idx_targets_domain ON public\.targets USING btree \(domain\)/,
  },
];

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase/migrations');
const INDEX_MIGRATION_FILE = '20261210000000_add_hot_query_indexes.sql';

const SUPABASE_AUTH_STUB_SQL = `
  CREATE SCHEMA IF NOT EXISTS auth;
  CREATE TABLE IF NOT EXISTS auth.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT
  );
  CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID AS $$
    SELECT NULL::uuid;
  $$ LANGUAGE sql STABLE;
`;

const PG_INDEXES_QUERY = `
  SELECT tablename, indexname, indexdef
  FROM pg_indexes
  WHERE schemaname = 'public'
    AND indexname = ANY($1::text[])
  ORDER BY indexname
`;

interface PgStep {
  type: 'exec' | 'query';
  sql: string;
  params?: unknown[];
}

interface PgStepResult {
  ok: boolean;
  rows?: Array<Record<string, unknown>>;
  error?: string;
}

interface PgIndexRow {
  tablename: string;
  indexname: string;
  indexdef: string;
}

interface PlanNode {
  'Node Type': string;
  'Index Name'?: string;
  'Relation Name'?: string;
  Plans?: PlanNode[];
}

const PGLITE_RUNNER_SCRIPT = `
import { PGlite } from '@electric-sql/pglite';

let input = '';
for await (const chunk of process.stdin) {
  input += chunk;
}
const steps = JSON.parse(input);
const db = new PGlite();
const results = [];

try {
  for (const step of steps) {
    try {
      if (step.type === 'exec') {
        await db.exec(step.sql);
        results.push({ ok: true });
      } else {
        const res = await db.query(step.sql, step.params);
        results.push({ ok: true, rows: res.rows });
      }
    } catch (err) {
      results.push({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }
} finally {
  await db.close();
}

process.stdout.write(JSON.stringify(results));
`;

function runInFreshPostgres(steps: PgStep[]): PgStepResult[] {
  const stdout = execFileSync(
    process.execPath,
    ['--input-type=module', '-e', PGLITE_RUNNER_SCRIPT],
    {
      cwd: process.cwd(),
      input: JSON.stringify(steps),
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    }
  );
  return JSON.parse(stdout) as PgStepResult[];
}

function loadMigrationSteps(): PgStep[] {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  return [
    { type: 'exec', sql: SUPABASE_AUTH_STUB_SQL },
    ...files.map(
      (file): PgStep => ({
        type: 'exec',
        sql: fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'),
      })
    ),
  ];
}

function assertHotQueryIndexesPresent(rows: PgIndexRow[]): void {
  const byName = new Map(rows.map((row) => [row.indexname, row]));

  for (const expected of EXPECTED_HOT_QUERY_INDEXES) {
    const actual = byName.get(expected.name);
    if (!actual) {
      throw new Error(
        `Missing expected secondary index "${expected.name}" on "${expected.table}"`
      );
    }
    if (actual.tablename !== expected.table) {
      throw new Error(
        `Index "${expected.name}" is on table "${actual.tablename}", expected "${expected.table}"`
      );
    }
    if (!expected.definitionPattern.test(actual.indexdef)) {
      throw new Error(
        `Index "${expected.name}" definition "${actual.indexdef}" did not match ${expected.definitionPattern}`
      );
    }
    if (/CREATE UNIQUE INDEX/i.test(actual.indexdef)) {
      throw new Error(
        `Index "${expected.name}" must be non-unique, got "${actual.indexdef}"`
      );
    }
  }
}

function collectPlanNodes(node: PlanNode, out: PlanNode[] = []): PlanNode[] {
  out.push(node);
  if (Array.isArray(node.Plans)) {
    for (const child of node.Plans) {
      collectPlanNodes(child, out);
    }
  }
  return out;
}

describe('Hot Query Secondary Indexes Schema Verification', () => {
  const expectedIndexNames = EXPECTED_HOT_QUERY_INDEXES.map((idx) => idx.name);
  const indexMigrationSql = fs.readFileSync(
    path.join(MIGRATIONS_DIR, INDEX_MIGRATION_FILE),
    'utf8'
  );

  it('applies all migrations cleanly, supports idempotent re-runs, and creates all 7 indexes in pg_indexes', () => {
    const migrationSteps = loadMigrationSteps();
    const steps: PgStep[] = [
      ...migrationSteps,
      // Re-apply the index migration to verify idempotency (CREATE INDEX IF NOT EXISTS)
      { type: 'exec', sql: indexMigrationSql },
      // Inspect pg_indexes
      { type: 'query', sql: PG_INDEXES_QUERY, params: [expectedIndexNames] },
      // Verify targets(domain) allows duplicate values (no UNIQUE constraint)
      {
        type: 'exec',
        sql: `
          INSERT INTO targets (domain, base_url) VALUES
            ('github.com/org/repo', 'https://github.com/org/repo'),
            ('github.com/org/repo', 'https://github.com/org/repo');
        `,
      },
      {
        type: 'query',
        sql: `SELECT COUNT(*)::int AS count FROM targets WHERE domain = 'github.com/org/repo'`,
      },
    ];

    const results = runInFreshPostgres(steps);
    for (const result of results) {
      expect(result.ok).toBe(true);
    }

    const pgIndexesRows = results[migrationSteps.length + 1]
      .rows as unknown as PgIndexRow[];
    expect(() => assertHotQueryIndexesPresent(pgIndexesRows)).not.toThrow();

    const duplicateCountRow = results[results.length - 1].rows?.[0] as {
      count: number;
    };
    expect(duplicateCountRow.count).toBe(2);
  });

  it('fails schema verification if any of the 7 expected indexes is dropped', () => {
    const migrationSteps = loadMigrationSteps();
    const steps: PgStep[] = [...migrationSteps];

    // For each expected index: drop it, query pg_indexes, then restore via the idempotent migration
    for (const expected of EXPECTED_HOT_QUERY_INDEXES) {
      steps.push({ type: 'exec', sql: `DROP INDEX public.${expected.name};` });
      steps.push({
        type: 'query',
        sql: PG_INDEXES_QUERY,
        params: [expectedIndexNames],
      });
      steps.push({ type: 'exec', sql: indexMigrationSql });
      steps.push({
        type: 'query',
        sql: PG_INDEXES_QUERY,
        params: [expectedIndexNames],
      });
    }

    const results = runInFreshPostgres(steps);
    for (const result of results) {
      expect(result.ok).toBe(true);
    }

    let cursor = migrationSteps.length;
    for (const expected of EXPECTED_HOT_QUERY_INDEXES) {
      const afterDropRows = results[cursor + 1].rows as unknown as PgIndexRow[];
      expect(() => assertHotQueryIndexesPresent(afterDropRows)).toThrow(
        `Missing expected secondary index "${expected.name}"`
      );

      const afterRestoreRows = results[cursor + 3]
        .rows as unknown as PgIndexRow[];
      expect(() => assertHotQueryIndexesPresent(afterRestoreRows)).not.toThrow();
      cursor += 4;
    }
  });

  it('uses index scans instead of sequential scans for all 7 hot query patterns on a seeded dataset', () => {
    const migrationSteps = loadMigrationSteps();
    const seedSql = `
      INSERT INTO targets (id, domain, base_url, status)
      SELECT
        gen_random_uuid(),
        'target-' || g || '.example.com',
        'https://target-' || g || '.example.com',
        'verified'
      FROM generate_series(1, 2000) AS g;

      INSERT INTO scans (id, target_id, status, profile, started_at, completed_at)
      SELECT
        gen_random_uuid(),
        t.id,
        'completed',
        'standard',
        now() - ((row_number() OVER ()) * interval '1 minute'),
        now() - ((row_number() OVER ()) * interval '1 minute') + interval '30 seconds'
      FROM targets t
      CROSS JOIN generate_series(1, 2) AS s;

      INSERT INTO discovered_urls (scan_id, url, method, status_code, discovered_by)
      SELECT
        s.id,
        'https://example.com/path/' || g,
        'GET',
        200,
        'katana'
      FROM scans s
      CROSS JOIN generate_series(1, 3) AS g;

      INSERT INTO discovered_technologies (scan_id, technology, version, confidence)
      SELECT
        s.id,
        'Next.js',
        '16.2',
        0.95
      FROM scans s
      CROSS JOIN generate_series(1, 2) AS g;

      INSERT INTO candidate_findings (scan_id, title, severity, confidence, reasoning)
      SELECT
        s.id,
        'Finding ' || g,
        'HIGH',
        0.8,
        'Automated check'
      FROM scans s
      CROSS JOIN generate_series(1, 2) AS g;

      INSERT INTO confirmed_findings (candidate_finding_id, severity, confirmed)
      SELECT
        cf.id,
        cf.severity,
        true
      FROM candidate_findings cf;

      INSERT INTO reports (scan_id, title, summary)
      SELECT
        s.id,
        'Report for ' || s.id,
        'Summary'
      FROM scans s;

      ANALYZE;
    `;

    const explainQueries: Array<{
      label: string;
      expectedIndex: string;
      sql: string;
    }> = [
      {
        label: 'discovered_urls by scan_id',
        expectedIndex: 'idx_discovered_urls_scan_id',
        sql: `
          EXPLAIN (FORMAT JSON)
          SELECT * FROM discovered_urls
          WHERE scan_id = (SELECT id FROM scans LIMIT 1)
          ORDER BY id ASC
        `,
      },
      {
        label: 'discovered_technologies by scan_id',
        expectedIndex: 'idx_discovered_technologies_scan_id',
        sql: `
          EXPLAIN (FORMAT JSON)
          SELECT id, technology, confidence FROM discovered_technologies
          WHERE scan_id = (SELECT id FROM scans LIMIT 1)
        `,
      },
      {
        label: 'confirmed_findings by candidate_finding_id',
        expectedIndex: 'idx_confirmed_findings_candidate_finding_id',
        sql: `
          EXPLAIN (FORMAT JSON)
          SELECT id, severity, confirmed, created_at, candidate_finding_id
          FROM confirmed_findings
          WHERE candidate_finding_id = (SELECT id FROM candidate_findings LIMIT 1)
        `,
      },
      {
        label: 'reports by scan_id',
        expectedIndex: 'idx_reports_scan_id',
        sql: `
          EXPLAIN (FORMAT JSON)
          SELECT * FROM reports
          WHERE scan_id = (SELECT id FROM scans LIMIT 1)
          ORDER BY created_at DESC LIMIT 1
        `,
      },
      {
        label: 'scans by target_id',
        expectedIndex: 'idx_scans_target_id',
        sql: `
          EXPLAIN (FORMAT JSON)
          SELECT id, status, started_at FROM scans
          WHERE target_id = (SELECT id FROM targets LIMIT 1)
        `,
      },
      {
        label: 'scans ordered by started_at DESC',
        expectedIndex: 'idx_scans_started_at_desc',
        sql: `
          EXPLAIN (FORMAT JSON)
          SELECT id, status, started_at, target_id FROM scans
          ORDER BY started_at DESC LIMIT 20
        `,
      },
      {
        label: 'targets by domain',
        expectedIndex: 'idx_targets_domain',
        sql: `
          EXPLAIN (FORMAT JSON)
          SELECT id, domain, base_url FROM targets
          WHERE domain = 'target-1000.example.com' LIMIT 1
        `,
      },
    ];

    const steps: PgStep[] = [
      ...migrationSteps,
      { type: 'exec', sql: seedSql },
      ...explainQueries.map(
        (q): PgStep => ({ type: 'query', sql: q.sql })
      ),
    ];

    const results = runInFreshPostgres(steps);
    for (const result of results) {
      expect(result.ok).toBe(true);
    }

    const planStartIndex = migrationSteps.length + 1;
    explainQueries.forEach((q, idx) => {
      const planRow = results[planStartIndex + idx].rows?.[0] as {
        'QUERY PLAN': Array<{ Plan: PlanNode }>;
      };
      const planRoot = planRow['QUERY PLAN'][0].Plan;
      const nodes = collectPlanNodes(planRoot);
      const usesExpectedIndex = nodes.some(
        (n) =>
          (n['Node Type'] === 'Index Scan' ||
            n['Node Type'] === 'Index Only Scan' ||
            n['Node Type'] === 'Bitmap Index Scan') &&
          n['Index Name'] === q.expectedIndex
      );
      expect({
        label: q.label,
        usesExpectedIndex,
        nodes: nodes.map((n) => ({
          type: n['Node Type'],
          index: n['Index Name'],
        })),
      }).toEqual(
        expect.objectContaining({ label: q.label, usesExpectedIndex: true })
      );
    });
  });
});
