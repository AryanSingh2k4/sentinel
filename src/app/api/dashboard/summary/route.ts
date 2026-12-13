import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveScanTarget } from '@/lib/utils/target-resolver';

export const dynamic = 'force-dynamic';

interface DashboardSummary {
  counts: {
    activeScans: number;
    criticalFindings: number;
    pendingReviews: number;
    verifiedIssues: number;
    totalScans: number;
    totalTechnologies: number;
    totalFindings: number;
  };
  recentScans: any[];
  technologies: any[];
  findings: any[];
  confirmedFindings: any[];
}

const CACHE_TTL_MS = 3_000;
const CACHE_MAX_ENTRIES = 200;
const CACHE_HEADERS = {
  'Cache-Control': 'private, max-age=2, stale-while-revalidate=5',
};

const cachedSummaryByUser = new Map<string, { data: DashboardSummary; cachedAt: number }>();

const ACTIVE_STATUSES = [
  'QUEUED',
  'RECON',
  'ATTACK',
  'SECRETS',
  'SECRET_SCAN',
  'VALIDATION',
  'PATCHING',
  'PATCH',
  'REPORTING',
];

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = Date.now();
    const cachedSummary = cachedSummaryByUser.get(user.id);
    if (cachedSummary && now - cachedSummary.cachedAt < CACHE_TTL_MS) {
      return NextResponse.json(cachedSummary.data, { headers: CACHE_HEADERS });
    }

    const [
      activeScans,
      criticalFindings,
      verifiedIssues,
      totalScans,
      totalTechnologies,
      totalFindings,
      totalConfirmed,
      recentScansResult,
      technologiesResult,
      findingsResult,
      confirmedFindingsResult,
    ] = await Promise.all([
      supabase
        .from('scans')
        .select('*', { count: 'exact', head: true })
        .in('status', ACTIVE_STATUSES),
      supabase
        .from('confirmed_findings')
        .select('*', { count: 'exact', head: true })
        .eq('confirmed', true)
        .in('severity', ['critical', 'high']),
      supabase
        .from('confirmed_findings')
        .select('*', { count: 'exact', head: true })
        .eq('confirmed', true),
      supabase.from('scans').select('*', { count: 'exact', head: true }),
      supabase
        .from('discovered_technologies')
        .select('*', { count: 'exact', head: true }),
      supabase.from('candidate_findings').select('*', { count: 'exact', head: true }),
      supabase.from('confirmed_findings').select('*', { count: 'exact', head: true }),
      supabase
        .from('scans')
        .select(`
          id,
          status,
          started_at,
          completed_at,
          profile,
          target_id,
          targets ( id, domain, base_url )
        `)
        .order('started_at', { ascending: false })
        .limit(12),
      supabase
        .from('discovered_technologies')
        .select('id, technology, confidence')
        .limit(25),
      supabase
        .from('candidate_findings')
        .select('id, title, severity, confidence, reasoning, created_at')
        .order('created_at', { ascending: false })
        .limit(12),
      supabase
        .from('confirmed_findings')
        .select(`
          id,
          severity,
          confirmed,
          created_at,
          candidate_findings (
            title
          )
        `)
        .order('created_at', { ascending: false })
        .limit(12),
    ]);

    const recentScans = (recentScansResult.data || []).map((scan: any) => {
      const resolved = resolveScanTarget(scan);
      return {
        ...scan,
        target: resolved.display,
        target_raw: resolved.raw,
        target_type: resolved.targetType,
        targets: {
          domain: resolved.display,
          base_url: resolved.baseUrl,
        },
      };
    });

    const totalCandidateCount = totalFindings.count ?? 0;
    const totalConfirmedCount = totalConfirmed.count ?? 0;

    const summary: DashboardSummary = {
      counts: {
        activeScans: activeScans.count ?? 0,
        criticalFindings: criticalFindings.count ?? 0,
        pendingReviews: Math.max(0, totalCandidateCount - totalConfirmedCount),
        verifiedIssues: verifiedIssues.count ?? 0,
        totalScans: totalScans.count ?? 0,
        totalTechnologies: totalTechnologies.count ?? 0,
        totalFindings: totalCandidateCount,
      },
      recentScans,
      technologies: technologiesResult.data || [],
      findings: findingsResult.data || [],
      confirmedFindings: confirmedFindingsResult.data || [],
    };

    if (cachedSummaryByUser.size >= CACHE_MAX_ENTRIES) {
      const oldestKey = cachedSummaryByUser.keys().next().value;
      if (oldestKey !== undefined) {
        cachedSummaryByUser.delete(oldestKey);
      }
    }
    cachedSummaryByUser.set(user.id, { data: summary, cachedAt: Date.now() });

    return NextResponse.json(summary, { headers: CACHE_HEADERS });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
