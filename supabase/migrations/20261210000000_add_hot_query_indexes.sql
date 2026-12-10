-- Targeted secondary B-tree indexes on seven hot query columns.
--
-- Zero-downtime production rollout guidance:
-- Standard migration runners (including Supabase CLI) execute migration files
-- inside a transaction block, where PostgreSQL forbids `CREATE INDEX CONCURRENTLY`.
-- For large existing production tables where write locks must be avoided, run
-- each statement below individually OUTSIDE a transaction block (e.g. via psql
-- with autocommit enabled) BEFORE applying this migration; the idempotent
-- `CREATE INDEX IF NOT EXISTS` statements below will then act as safe no-ops:
--
--   CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_discovered_urls_scan_id
--     ON discovered_urls (scan_id);
--   CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_discovered_technologies_scan_id
--     ON discovered_technologies (scan_id);
--   CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_confirmed_findings_candidate_finding_id
--     ON confirmed_findings (candidate_finding_id);
--   CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reports_scan_id
--     ON reports (scan_id);
--   CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_scans_target_id
--     ON scans (target_id);
--   CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_scans_started_at_desc
--     ON scans (started_at DESC);
--   CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_targets_domain
--     ON targets (domain);
--
-- Note: `targets(domain)` is intentionally indexed as a non-unique B-tree index
-- because existing rows or Git repository aliases may share domain values.

-- 1. Per-scan URL lookups and exact counts (scan detail, report detail, AttackAgent)
CREATE INDEX IF NOT EXISTS idx_discovered_urls_scan_id
    ON discovered_urls (scan_id);

-- 2. Per-scan technology lookups (scan detail, report detail, ReportAgent)
CREATE INDEX IF NOT EXISTS idx_discovered_technologies_scan_id
    ON discovered_technologies (scan_id);

-- 3. Finding verification joins and IN filters (scan detail, report detail, ReportAgent)
CREATE INDEX IF NOT EXISTS idx_confirmed_findings_candidate_finding_id
    ON confirmed_findings (candidate_finding_id);

-- 4. Per-scan report retrieval and dashboard fallback lookups (report detail, dashboard)
CREATE INDEX IF NOT EXISTS idx_reports_scan_id
    ON reports (scan_id);

-- 5. Target joins and row-level security lookups on scans (dashboard, secrets, RLS)
CREATE INDEX IF NOT EXISTS idx_scans_target_id
    ON scans (target_id);

-- 6. Newest-first scan history lists without full-table sorts (dashboard, secrets)
CREATE INDEX IF NOT EXISTS idx_scans_started_at_desc
    ON scans (started_at DESC);

-- 7. Non-unique target lookup by domain during scan creation (POST /api/scans)
CREATE INDEX IF NOT EXISTS idx_targets_domain
    ON targets (domain);
