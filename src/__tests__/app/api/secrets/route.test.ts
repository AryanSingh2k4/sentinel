/** @jest-environment node */

import { performance } from 'perf_hooks';
import { GET } from '@/app/api/secrets/route';
import * as targetResolver from '@/lib/utils/target-resolver';

interface MockScan {
  id: string;
  status: string | null;
  started_at: string | null;
  completed_at: string | null;
  profile?: string | null;
  targets?:
    | { domain?: string | null; base_url?: string | null }
    | Array<{ domain?: string | null; base_url?: string | null }>
    | null;
}

interface MockCandidateFinding {
  id: string;
  scan_id: string | null;
  title: string | null;
  severity: string | null;
  confidence: number | null;
  reasoning: string | null;
  created_at: string;
}

interface MockConfirmedFinding {
  id: string;
  candidate_finding_id: string | null;
  severity: string | null;
  confirmed: boolean;
  created_at: string;
}

interface SecretsApiResponse {
  metrics: {
    totalRepositoriesAudited: number;
    verifiedActiveKeysCount: number;
    totalSecretsCount: number;
    falsePositivesFilteredCount: number;
    detectorBreakdown: Record<string, number>;
  };
  secrets: Array<{
    id: string;
    scanId: string | null;
    title: string | null;
    severity: string;
    confidence: number;
    reasoning: string | null;
    detector: string;
    fileLocation: string;
    commit: string | null;
    author: string | null;
    secretSnippet: string | null;
    verifiedLive: boolean;
    triageStatus: string;
    confirmed: boolean | null;
    isFalsePositive: boolean;
    repoTarget: string;
    createdAt: string;
  }>;
  scans: Array<{
    id: string;
    target: string;
    target_raw: string;
    target_type: string;
    status: string;
    started_at: string | null;
    completed_at: string | null;
    duration: string;
    secretsCount: number;
    verifiedCount: number;
  }>;
}

const mockGetUser = jest.fn();
const mockFrom = jest.fn();

jest.mock('../../../../lib/supabase/server', () => ({
  createClient: jest.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

jest.mock('../../../../lib/agents/base', () => ({
  supabaseAdmin: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

jest.mock('../../../../lib/utils/target-resolver', () => {
  const actual = jest.requireActual<typeof import('@/lib/utils/target-resolver')>(
    '../../../../lib/utils/target-resolver'
  );
  return {
    ...actual,
    resolveScanTarget: jest.fn(actual.resolveScanTarget),
  };
});

interface MockQueryChain {
  select: jest.Mock<MockQueryChain, unknown[]>;
  order: jest.Mock<MockQueryChain, unknown[]>;
  limit: jest.Mock<Promise<{ data: unknown[]; error: null }>, unknown[]>;
  then: Promise<{ data: unknown[]; error: null }>['then'];
}

function setupSupabaseMock(fixtures: {
  scans: MockScan[];
  candidate_findings: MockCandidateFinding[];
  confirmed_findings: MockConfirmedFinding[];
}) {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'test-user' } } });
  mockFrom.mockImplementation((table: string) => {
    const rows =
      table === 'scans'
        ? fixtures.scans
        : table === 'candidate_findings'
          ? fixtures.candidate_findings
          : table === 'confirmed_findings'
            ? fixtures.confirmed_findings
            : [];

    const queryResult = Promise.resolve({ data: rows as unknown[], error: null });
    const chain: MockQueryChain = {
      select: jest.fn<MockQueryChain, unknown[]>(() => chain),
      order: jest.fn<MockQueryChain, unknown[]>(() => chain),
      limit: jest.fn<Promise<{ data: unknown[]; error: null }>, unknown[]>(() => queryResult),
      then: (resolve, reject) => queryResult.then(resolve, reject),
    };
    return chain;
  });
}

/**
 * Reference implementation of the pre-optimization O(G * S) + uncached + triple-parse logic
 * used to verify exact response equivalence and measure before/after latency.
 */
function runBaselineAggregation(
  scans: MockScan[],
  candidateFindings: MockCandidateFinding[],
  confirmedFindings: MockConfirmedFinding[]
): SecretsApiResponse {
  const baselineResolveScanTarget = (scan: MockScan | null | undefined) => {
    const raw = targetResolver.extractTargetString(scan);
    const gitInfo = targetResolver.parseGitTarget(raw);
    const isProfileGit = Boolean(scan?.profile && scan.profile.toLowerCase().includes('git'));
    const isGit = gitInfo.isGit || isProfileGit;
    const display = targetResolver.formatTargetDisplay(raw);
    const shortDisplay = targetResolver.formatTargetDisplay(raw, { shortGit: true });
    let baseUrl = raw;
    if (gitInfo.isGit) {
      baseUrl = gitInfo.httpUrl;
    } else if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = `https://${baseUrl}`;
    }
    return {
      raw,
      display,
      shortDisplay,
      baseUrl,
      targetType: isGit ? ('git' as const) : ('web' as const),
      gitInfo,
    };
  };

  const formatDuration = (startedAt: string | null, completedAt: string | null): string => {
    if (!startedAt) return '-';
    const start = new Date(startedAt).getTime();
    const end = completedAt ? new Date(completedAt).getTime() : Date.now();
    const diffSec = Math.max(0, Math.floor((end - start) / 1000));
    if (diffSec < 60) return `${diffSec}s`;
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    return `${mins}m ${secs}s`;
  };

  const scanMap = new Map<string, MockScan>();
  scans.forEach((scan) => scanMap.set(scan.id, scan));

  const confirmedMap = new Map<string, MockConfirmedFinding>();
  confirmedFindings.forEach((cf) => {
    if (cf.candidate_finding_id) confirmedMap.set(cf.candidate_finding_id, cf);
  });

  const secretFindings = candidateFindings.filter((f) => {
    const title = (f.title || '').toLowerCase();
    const reasoning = (f.reasoning || '').toLowerCase();
    return (
      title.startsWith('exposed secret') ||
      reasoning.includes('detector:') ||
      reasoning.includes('vulnerability:') ||
      reasoning.includes('cwe-') ||
      title.includes('secret') ||
      title.includes('injection') ||
      title.includes('xss') ||
      title.includes('traversal') ||
      title.includes('rce') ||
      title.includes('ssrf') ||
      reasoning.includes('trufflehog')
    );
  });

  const secretsInventory = secretFindings.map((finding) => {
    const reasoning = finding.reasoning || '';
    const title = finding.title || '';
    const scan = finding.scan_id ? scanMap.get(finding.scan_id) : null;
    const confirmedData = confirmedMap.get(finding.id);

    let detector = 'Code Vulnerability';
    const vulnMatch = reasoning.match(/Vulnerability:\s*([^\r\n]+)/i);
    const detectorMatch = reasoning.match(/Detector:\s*([^\r\n]+)/i);
    if (vulnMatch && vulnMatch[1]) {
      detector = vulnMatch[1].trim();
    } else if (detectorMatch && detectorMatch[1]) {
      detector = detectorMatch[1].trim();
    } else {
      const titleMatch = title.match(/Exposed Secret:\s*([^\s]+)/i);
      if (titleMatch && titleMatch[1]) {
        detector = titleMatch[1].trim();
      } else if (title) {
        detector = title.split(' in ')[0] || 'Vulnerability';
      }
    }

    let fileLocation = 'Unknown file';
    const fileMatch = reasoning.match(/File:\s*([^\r\n]+)/i);
    if (fileMatch && fileMatch[1]) {
      fileLocation = fileMatch[1].trim();
    } else {
      const titleFileMatch = title.match(/in\s+([^\r\n]+)$/i);
      if (titleFileMatch && titleFileMatch[1]) {
        fileLocation = titleFileMatch[1].trim();
      }
    }

    const lineMatch = reasoning.match(/Line:\s*(\d+)/i);
    if (lineMatch && lineMatch[1] && !fileLocation.includes(':')) {
      fileLocation = `${fileLocation}:${lineMatch[1]}`;
    }

    let commit: string | null = null;
    const commitMatch = reasoning.match(/Commit:\s*([^\r\n]+)/i);
    if (commitMatch && commitMatch[1]) commit = commitMatch[1].trim();

    let author: string | null = null;
    const authorMatch = reasoning.match(/Author:\s*([^\r\n]+)/i);
    if (authorMatch && authorMatch[1]) author = authorMatch[1].trim();

    let secretSnippet: string | null = null;
    const snippetMatch = reasoning.match(/Secret Snippet:\s*([^\r\n]+)/i);
    const codeSnippetMatch = reasoning.match(
      /Vulnerable Code Snippet:\r?\n([\s\S]*?)(?=(?:\r?\n\r?\nRemediation:|$))/i
    );
    if (snippetMatch && snippetMatch[1]) {
      secretSnippet = snippetMatch[1].trim();
    } else if (codeSnippetMatch && codeSnippetMatch[1]) {
      secretSnippet = codeSnippetMatch[1].trim();
    }

    const isVerifiedLive =
      reasoning.includes('VERIFIED LIVE') ||
      finding.confidence === 100 ||
      reasoning.toLowerCase().includes('(active secret)');

    const triageStatus = confirmedData
      ? confirmedData.confirmed
        ? 'CONFIRMED'
        : 'FALSE_POSITIVE'
      : 'PENDING';

    const resolved = baselineResolveScanTarget(scan);
    let repoTarget = resolved.display;
    if (!repoTarget || targetResolver.isPlaceholder(repoTarget)) {
      const gitInfo = targetResolver.parseGitTarget(finding.reasoning);
      if (gitInfo.isGit) {
        repoTarget = gitInfo.fullName;
      } else {
        const match = finding.reasoning?.match(
          /(?:github\.com|gitlab\.com|bitbucket\.org)\/([^\/\s]+)\/([^\/\s#?]+)/i
        );
        if (match) {
          repoTarget = `${match[1]}/${match[2].replace(/\.git$/, '')}`;
        } else {
          repoTarget = scan?.id ? `Scan #${scan.id.slice(0, 8)}` : 'Audited Codebase';
        }
      }
    }

    return {
      id: finding.id,
      scanId: finding.scan_id,
      title: finding.title,
      severity: finding.severity || (isVerifiedLive ? 'critical' : 'high'),
      confidence: finding.confidence ?? (isVerifiedLive ? 100 : 85),
      reasoning: finding.reasoning,
      detector,
      fileLocation,
      commit,
      author,
      secretSnippet,
      verifiedLive: isVerifiedLive,
      triageStatus,
      confirmed: confirmedData ? confirmedData.confirmed : null,
      isFalsePositive: confirmedData ? confirmedData.confirmed === false : false,
      repoTarget,
      createdAt: finding.created_at,
    };
  });

  const scanIdsWithSecrets = new Set(secretsInventory.map((s) => s.scanId).filter(Boolean));
  const isGitTarget = (domainOrUrl: string) => {
    if (!domainOrUrl) return false;
    const d = domainOrUrl.toLowerCase();
    return (
      d.includes('github.com') ||
      d.includes('gitlab.com') ||
      d.includes('bitbucket.org') ||
      d.endsWith('.git') ||
      d.startsWith('git@') ||
      d.startsWith('git://') ||
      /^[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+$/.test(domainOrUrl.trim())
    );
  };

  const gitScans = scans.filter((scan) => {
    if (scanIdsWithSecrets.has(scan.id)) return true;
    if (scan.status === 'SECRETS' || scan.status === 'SECRET_SCAN') return true;
    const resolved = baselineResolveScanTarget(scan);
    return resolved.targetType === 'git' || isGitTarget(resolved.raw);
  });

  const uniqueRepoTargets = new Set<string>();
  gitScans.forEach((scan) => {
    const resolved = baselineResolveScanTarget(scan);
    if (resolved.display && !targetResolver.isPlaceholder(resolved.display)) {
      uniqueRepoTargets.add(resolved.display);
    }
  });
  const totalRepositoriesAudited =
    uniqueRepoTargets.size > 0 ? uniqueRepoTargets.size : gitScans.length;

  const verifiedActiveKeysCount = secretsInventory.filter(
    (s) => s.verifiedLive && !s.isFalsePositive
  ).length;
  const totalSecretsCount = secretsInventory.length;
  const falsePositivesFilteredCount = secretsInventory.filter((s) => s.isFalsePositive).length;

  const detectorBreakdown: Record<string, number> = {};
  secretsInventory.forEach((s) => {
    const d = s.detector || 'Pattern Heuristic';
    detectorBreakdown[d] = (detectorBreakdown[d] || 0) + 1;
  });

  const scanHistory = gitScans.map((scan) => {
    const resolved = baselineResolveScanTarget(scan);
    const domain = resolved.display;
    const scanSecrets = secretsInventory.filter((s) => s.scanId === scan.id);
    const verifiedCount = scanSecrets.filter((s) => s.verifiedLive && !s.isFalsePositive).length;

    return {
      id: scan.id,
      target: domain,
      target_raw: resolved.raw,
      target_type: 'git',
      status: scan.status || 'QUEUED',
      started_at: scan.started_at,
      completed_at: scan.completed_at,
      duration: formatDuration(scan.started_at, scan.completed_at),
      secretsCount: scanSecrets.length,
      verifiedCount,
    };
  });

  return {
    metrics: {
      totalRepositoriesAudited,
      verifiedActiveKeysCount,
      totalSecretsCount,
      falsePositivesFilteredCount,
      detectorBreakdown,
    },
    secrets: secretsInventory,
    scans: scanHistory,
  };
}

describe('GET /api/secrets', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('preserves exact response structure across findings, zero-finding scans, placeholders, and unmatched scan IDs', async () => {
    const scans: MockScan[] = [
      {
        id: 'scan-git-1',
        status: 'COMPLETED',
        started_at: '2026-01-01T10:00:00.000Z',
        completed_at: '2026-01-01T10:01:30.000Z',
        targets: { domain: 'https://github.com/acme/payments.git', base_url: null },
      },
      {
        id: 'scan-git-empty',
        status: 'COMPLETED',
        started_at: '2026-01-01T11:00:00.000Z',
        completed_at: '2026-01-01T11:00:45.000Z',
        targets: { domain: 'git@github.com:acme/clean-repo.git', base_url: null },
      },
      {
        id: 'scan-placeholder',
        status: 'SECRET_SCAN',
        started_at: '2026-01-01T12:00:00.000Z',
        completed_at: '2026-01-01T12:00:10.000Z',
        targets: { domain: 'Unknown Target', base_url: null },
      },
      {
        id: 'scan-web-only',
        status: 'COMPLETED',
        started_at: '2026-01-01T13:00:00.000Z',
        completed_at: '2026-01-01T13:00:20.000Z',
        targets: { domain: 'https://example.com', base_url: 'https://example.com' },
      },
    ];

    const candidateFindings: MockCandidateFinding[] = [
      {
        id: 'finding-1',
        scan_id: 'scan-git-1',
        title: 'Exposed Secret: AWS in src/config.ts',
        severity: 'critical',
        confidence: 100,
        reasoning: 'Detector: AWS\nFile: src/config.ts\nLine: 12\nVERIFIED LIVE',
        created_at: '2026-01-01T10:00:30.000Z',
      },
      {
        id: 'finding-2',
        scan_id: 'scan-git-1',
        title: 'Exposed Secret: OpenAI in src/ai.ts',
        severity: 'high',
        confidence: 100,
        reasoning: 'Detector: OpenAI\nFile: src/ai.ts\nVERIFIED LIVE',
        created_at: '2026-01-01T10:00:45.000Z',
      },
      {
        id: 'finding-orphan-regex',
        scan_id: 'missing-scan-id',
        title: 'Exposed Secret: Stripe in src/billing.ts',
        severity: 'high',
        confidence: 85,
        reasoning: 'Detector: Stripe\nFound in github.com/acme/orphan-repo.git',
        created_at: '2026-01-01T10:05:00.000Z',
      },
      {
        id: 'finding-null-scan',
        scan_id: null,
        title: 'Exposed Secret: GitHub in src/auth.ts',
        severity: 'medium',
        confidence: 80,
        reasoning: 'Detector: GitHub\nFile: src/auth.ts',
        created_at: '2026-01-01T10:06:00.000Z',
      },
      {
        id: 'finding-placeholder-scan',
        scan_id: 'scan-placeholder',
        title: 'SQL Injection in src/db.ts',
        severity: 'high',
        confidence: 90,
        reasoning: 'Vulnerability: SQL Injection (CWE-89)\nFile: src/db.ts',
        created_at: '2026-01-01T12:00:05.000Z',
      },
    ];

    const confirmedFindings: MockConfirmedFinding[] = [
      {
        id: 'cf-1',
        candidate_finding_id: 'finding-1',
        severity: 'critical',
        confirmed: true,
        created_at: '2026-01-01T10:01:00.000Z',
      },
      {
        id: 'cf-2',
        candidate_finding_id: 'finding-2',
        severity: 'high',
        confirmed: false,
        created_at: '2026-01-01T10:01:05.000Z',
      },
    ];

    setupSupabaseMock({
      scans,
      candidate_findings: candidateFindings,
      confirmed_findings: confirmedFindings,
    });

    const response = await GET();
    const json = (await response.json()) as SecretsApiResponse;
    const baseline = runBaselineAggregation(scans, candidateFindings, confirmedFindings);

    expect(response.status).toBe(200);
    expect(json).toEqual(baseline);

    // Explicit edge-case assertions
    const emptyScan = json.scans.find((s) => s.id === 'scan-git-empty');
    expect(emptyScan).toMatchObject({ secretsCount: 0, verifiedCount: 0 });

    const placeholderScan = json.scans.find((s) => s.id === 'scan-placeholder');
    expect(placeholderScan).toMatchObject({
      target: 'Active Target',
      secretsCount: 1,
      verifiedCount: 0,
    });

    const orphanRegexFinding = json.secrets.find((s) => s.id === 'finding-orphan-regex');
    expect(orphanRegexFinding?.repoTarget).toBe('acme/orphan-repo');

    const nullScanFinding = json.secrets.find((s) => s.id === 'finding-null-scan');
    expect(nullScanFinding?.repoTarget).toBe('Audited Codebase');

    // Web-only scan should not appear in git scan history
    expect(json.scans.find((s) => s.id === 'scan-web-only')).toBeUndefined();
  });

  it('memoizes resolveScanTarget per scan ID and caches the null-scan fallback once', async () => {
    const scans: MockScan[] = Array.from({ length: 10 }, (_, i) => ({
      id: `scan-${i}`,
      status: 'COMPLETED',
      started_at: '2026-01-01T10:00:00.000Z',
      completed_at: '2026-01-01T10:01:00.000Z',
      targets: { domain: `https://github.com/org/repo-${i}.git`, base_url: null },
    }));

    const candidateFindings: MockCandidateFinding[] = [
      // 50 findings across the 10 scans
      ...Array.from({ length: 50 }, (_, i) => ({
        id: `finding-${i}`,
        scan_id: `scan-${i % 10}`,
        title: `Exposed Secret: AWS in src/file-${i}.ts`,
        severity: 'high',
        confidence: 100,
        reasoning: 'Detector: AWS\nVERIFIED LIVE',
        created_at: '2026-01-01T10:00:30.000Z',
      })),
      // 5 findings with null or unmatched scan_id
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `orphan-${i}`,
        scan_id: i % 2 === 0 ? null : `missing-${i}`,
        title: 'Exposed Secret: Stripe in src/orphan.ts',
        severity: 'high',
        confidence: 85,
        reasoning: 'Detector: Stripe',
        created_at: '2026-01-01T10:00:30.000Z',
      })),
    ];

    setupSupabaseMock({
      scans,
      candidate_findings: candidateFindings,
      confirmed_findings: [],
    });

    const resolveMock = targetResolver.resolveScanTarget as jest.MockedFunction<
      typeof targetResolver.resolveScanTarget
    >;
    resolveMock.mockClear();

    const response = await GET();
    expect(response.status).toBe(200);
    // 10 unique scans + 1 cached null-scan fallback = 11 total calls (vs 55 + 30 = 85 before)
    expect(resolveMock).toHaveBeenCalledTimes(11);
  });

  it('scales cleanly on 500 scans and 1,000 findings with exact parity and lower latency', async () => {
    const scans: MockScan[] = Array.from({ length: 500 }, (_, i) => {
      let domain = `https://github.com/org-${i % 25}/repo-${i}.git`;
      if (i % 10 === 0) domain = `git@github.com:org-${i % 25}/ssh-repo-${i}.git`;
      else if (i % 10 === 1) domain = `https://gitlab.com/group/sub/project-${i}.git`;
      else if (i % 10 === 2) domain = `org-${i % 25}/shorthand-${i}`;
      else if (i % 10 === 3) domain = 'Unknown Target';
      else if (i % 10 === 4) domain = `https://webapp-${i}.example.com`;

      return {
        id: `scan-${i}`,
        status: i % 10 === 3 ? 'SECRET_SCAN' : 'COMPLETED',
        started_at: '2026-01-01T10:00:00.000Z',
        completed_at: '2026-01-01T10:02:00.000Z',
        targets: { domain, base_url: null },
      };
    });

    const detectors = ['AWS', 'OpenAI', 'Stripe', 'GitHub', 'Slack'];
    const candidateFindings: MockCandidateFinding[] = Array.from({ length: 1000 }, (_, i) => {
      // Leave ~20% of scans with zero findings and include some unmatched/null scan_ids
      const scanId =
        i % 50 === 0 ? null : i % 50 === 1 ? `missing-scan-${i}` : `scan-${i % 400}`;
      const detector = detectors[i % detectors.length];
      const isLive = i % 3 === 0;
      return {
        id: `finding-${i}`,
        scan_id: scanId,
        title: `Exposed Secret: ${detector} in src/mod-${i % 20}/file.ts`,
        severity: isLive ? 'critical' : 'high',
        confidence: isLive ? 100 : 85,
        reasoning: `Detector: ${detector}\nFile: src/mod-${i % 20}/file.ts\nLine: ${(i % 200) + 1}${
          isLive ? '\nVERIFIED LIVE' : ''
        }`,
        created_at: '2026-01-01T10:01:00.000Z',
      };
    });

    const confirmedFindings: MockConfirmedFinding[] = Array.from({ length: 300 }, (_, i) => ({
      id: `cf-${i}`,
      candidate_finding_id: `finding-${i * 3}`,
      severity: 'high',
      confirmed: i % 2 === 0,
      created_at: '2026-01-01T10:01:30.000Z',
    }));

    setupSupabaseMock({
      scans,
      candidate_findings: candidateFindings,
      confirmed_findings: confirmedFindings,
    });

    // 1. Verify exact response equivalence and bounded resolveScanTarget calls
    const resolveMock = targetResolver.resolveScanTarget as jest.MockedFunction<
      typeof targetResolver.resolveScanTarget
    >;
    resolveMock.mockClear();

    const res = await GET();
    expect(res.status).toBe(200);
    const optimizedJson = (await res.json()) as SecretsApiResponse;
    expect(resolveMock.mock.calls.length).toBeLessThanOrEqual(501);

    const baselineJson = runBaselineAggregation(scans, candidateFindings, confirmedFindings);
    expect(optimizedJson).toEqual(baselineJson);

    // 2. Measure before-and-after latency over 10 iterations (warmed up)
    const { NextResponse } = await import('next/server');
    const iterations = 10;

    // Warmup
    runBaselineAggregation(scans, candidateFindings, confirmedFindings);
    await GET();

    const baselineStart = performance.now();
    for (let i = 0; i < iterations; i++) {
      const baselineRes = NextResponse.json(
        runBaselineAggregation(scans, candidateFindings, confirmedFindings)
      );
      await baselineRes.json();
    }
    const baselineMs = (performance.now() - baselineStart) / iterations;

    const optimizedStart = performance.now();
    for (let i = 0; i < iterations; i++) {
      const res = await GET();
      await res.json();
    }
    const optimizedMs = (performance.now() - optimizedStart) / iterations;

    console.info(
      `[GET /api/secrets benchmark: 500 scans, 1000 findings] baseline=${baselineMs.toFixed(
        2
      )}ms, optimized=${optimizedMs.toFixed(2)}ms (${(baselineMs / optimizedMs).toFixed(2)}x speedup)`
    );

    expect(optimizedMs).toBeLessThan(baselineMs);
  });
});
